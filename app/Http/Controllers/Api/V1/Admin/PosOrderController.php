<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\InventoryStock;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderPayment;
use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class PosOrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $orders = Order::query()
            ->with(['branch', 'customer', 'items', 'payments'])
            ->when($request->filled('status'), function ($query) use ($request) {
                $query->where('status', $request->string('status')->toString());
            })
            ->when($request->filled('payment_status'), function ($query) use ($request) {
                $query->where('payment_status', $request->string('payment_status')->toString());
            })
            ->latest()
            ->paginate(20);

        return response()->json([
            'success' => true,
            'message' => 'POS orders loaded successfully.',
            'data' => $orders,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'order_type' => ['required', Rule::in(['dine_in', 'takeaway', 'delivery'])],
            'table_label' => ['nullable', 'string', 'max:255'],
            'customer_name' => ['nullable', 'string', 'max:255'],
            'customer_phone' => ['nullable', 'string', 'max:50'],
            'payment_method' => ['nullable', Rule::in(['cash', 'card', 'bakong_qr', 'wallet', 'unpaid'])],
            'notes' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'exists:products,id'],
            'items.*.quantity' => ['required', 'numeric', 'min:0.001'],
            'items.*.unit_price' => ['nullable', 'numeric', 'min:0'],
        ]);

        $order = DB::transaction(function () use ($validated) {
            $paymentMethod = $validated['payment_method'] ?? 'cash';
            $isUnpaid = $paymentMethod === 'unpaid';

            $productIds = collect($validated['items'])->pluck('product_id')->unique()->values();
            $products = Product::whereIn('id', $productIds)->get()->keyBy('id');

            $firstProduct = $products->first();

            $businessId = $firstProduct?->business_id;
            $branchId = $firstProduct?->branch_id;

            $customer = $this->findOrCreateCustomer(
                $validated['customer_name'] ?? null,
                $validated['customer_phone'] ?? null
            );

            $subtotal = 0;
            $preparedItems = [];

            foreach ($validated['items'] as $item) {
                $product = $products->get($item['product_id']);

                if (!$product) {
                    abort(422, 'One selected product was not found.');
                }

                $quantity = (float) $item['quantity'];
                $unitPrice = (float) (
                    $item['unit_price']
                    ?? $product->price
                    ?? $product->selling_price
                    ?? $product->sale_price
                    ?? 0
                );

                $lineSubtotal = round($quantity * $unitPrice, 2);
                $subtotal += $lineSubtotal;

                $preparedItems[] = [
                    'product' => $product,
                    'quantity' => $quantity,
                    'unit_price' => $unitPrice,
                    'subtotal' => $lineSubtotal,
                ];
            }

            $discountTotal = 0;
            $taxTotal = 0;
            $deliveryFee = $validated['order_type'] === 'delivery' ? 0 : 0;
            $grandTotal = round($subtotal - $discountTotal + $taxTotal + $deliveryFee, 2);

            $order = Order::create($this->onlyExistingColumns('orders', [
                'order_number' => $this->generateOrderNumber(),
                'business_id' => $businessId,
                'branch_id' => $branchId,
                'created_by' => auth()->id(),
                'customer_id' => $customer?->id,
                'order_type' => $validated['order_type'],
                'order_source' => 'pos',
                'table_label' => $validated['table_label'] ?? null,
                'customer_name' => $validated['customer_name'] ?? null,
                'customer_phone' => $validated['customer_phone'] ?? null,
                'status' => $isUnpaid ? 'open' : 'completed',
                'payment_status' => $isUnpaid ? 'unpaid' : 'paid',
                'subtotal' => $subtotal,
                'discount_total' => $discountTotal,
                'tax_total' => $taxTotal,
                'delivery_fee' => $deliveryFee,
                'grand_total' => $grandTotal,
                'notes' => $validated['notes'] ?? null,
            ]));

            foreach ($preparedItems as $preparedItem) {
                $product = $preparedItem['product'];

                OrderItem::create($this->onlyExistingColumns('order_items', [
                    'order_id' => $order->id,
                    'product_id' => $product->id,
                    'product_variant_id' => null,
                    'product_name' => $product->name,
                    'product_sku' => $product->sku ?? null,
                    'quantity' => $preparedItem['quantity'],
                    'unit_price' => $preparedItem['unit_price'],
                    'subtotal' => $preparedItem['subtotal'],
                    'total' => $preparedItem['subtotal'],
                ]));

                $this->decreaseStock($product, $preparedItem['quantity'], $order);
            }

            if (!$isUnpaid) {
                OrderPayment::create($this->onlyExistingColumns('order_payments', [
                    'order_id' => $order->id,
                    'payment_method' => $paymentMethod,
                    'amount' => $grandTotal,
                    'status' => 'paid',
                    'paid_at' => now(),
                    'reference' => null,
                    'transaction_reference' => null,
                    'notes' => 'Paid from POS.',
                ]));
            }

            return $order->load(['branch', 'customer', 'items', 'payments']);
        });

        return response()->json([
            'success' => true,
            'message' => 'POS order created successfully.',
            'data' => $order,
        ], 201);
    }

    public function show(Order $order): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'POS order loaded successfully.',
            'data' => $order->load(['branch', 'customer', 'items', 'payments']),
        ]);
    }

    public function updateStatus(Request $request, Order $order): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['nullable', 'string', 'max:100'],
            'payment_status' => ['nullable', 'string', 'max:100'],
        ]);

        $order->update(array_filter([
            'status' => $validated['status'] ?? null,
            'payment_status' => $validated['payment_status'] ?? null,
        ], fn ($value) => $value !== null));

        return response()->json([
            'success' => true,
            'message' => 'Order status updated successfully.',
            'data' => $order->fresh()->load(['branch', 'customer', 'items', 'payments']),
        ]);
    }

    private function findOrCreateCustomer(?string $name, ?string $phone): ?Customer
    {
        if (!$name && !$phone) {
            return null;
        }

        if ($phone) {
            $existing = Customer::where('phone', $phone)->first();

            if ($existing) {
                return $existing;
            }
        }

        return Customer::create($this->onlyExistingColumns('customers', [
            'name' => $name ?: 'Walk-in Customer',
            'phone' => $phone,
            'status' => 'active',
        ]));
    }

    private function decreaseStock(Product $product, float $quantity, Order $order): void
    {
        if (!Schema::hasTable('inventory_stocks')) {
            return;
        }

        $stock = InventoryStock::where('product_id', $product->id)
            ->whereNull('product_variant_id')
            ->lockForUpdate()
            ->first();

        if (!$stock) {
            return;
        }

        $previousQty = (float) $stock->available_qty;
        $newQty = max(0, $previousQty - $quantity);

        $stock->update($this->onlyExistingColumns('inventory_stocks', [
            'available_qty' => $newQty,
            'stock_status' => $newQty <= (float) $stock->low_stock_threshold ? 'low_stock' : 'in_stock',
        ]));

        if (Schema::hasTable('stock_movements')) {
            StockMovement::create($this->onlyExistingColumns('stock_movements', [
                'business_id' => $order->business_id,
                'branch_id' => $order->branch_id,
                'product_id' => $product->id,
                'product_variant_id' => null,
                'movement_type' => 'sale',
                'quantity' => $quantity,
                'previous_qty' => $previousQty,
                'new_qty' => $newQty,
                'reference_type' => 'order',
                'reference_id' => $order->id,
                'note' => "POS order {$order->order_number}",
                'created_by' => auth()->id(),
            ]));
        }
    }

    private function generateOrderNumber(): string
    {
        do {
            $number = 'POS-' . now()->format('YmdHis') . '-' . Str::upper(Str::random(4));
        } while (Order::where('order_number', $number)->exists());

        return $number;
    }

    private function onlyExistingColumns(string $table, array $payload): array
    {
        if (!Schema::hasTable($table)) {
            return $payload;
        }

        $columns = array_flip(Schema::getColumnListing($table));

        return array_intersect_key($payload, $columns);
    }
}