<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\InventoryStock;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderPayment;
use App\Models\OrderStatusHistory;
use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class PosOrderController extends Controller
{
    public function index(): JsonResponse
    {
        $orders = Order::with(['business', 'branch', 'customer', 'items', 'payments'])
            ->where('order_source', 'pos')
            ->latest()
            ->paginate(50);

        return response()->json([
            'success' => true,
            'message' => 'POS orders loaded successfully.',
            'data' => $orders,
        ]);
    }

    public function show(Order $order): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'POS order loaded successfully.',
            'data' => $order->load([
                'business',
                'branch',
                'customer',
                'items.product',
                'payments',
                'statusHistories',
            ]),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'business_id' => ['nullable', 'exists:businesses,id'],
            'branch_id' => ['nullable', 'exists:branches,id'],
            'order_type' => ['required', Rule::in(['dine_in', 'takeaway', 'delivery'])],
            'table_label' => ['nullable', 'string', 'max:100'],
            'customer_name' => ['nullable', 'string', 'max:255'],
            'customer_phone' => ['nullable', 'string', 'max:50'],
            'payment_method' => ['required', Rule::in(['cash', 'card', 'bakong_qr', 'wallet', 'unpaid'])],
            'amount_paid' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'exists:products,id'],
            'items.*.quantity' => ['required', 'numeric', 'min:0.001'],
            'items.*.notes' => ['nullable', 'string'],
        ]);

        $order = DB::transaction(function () use ($validated) {
            $productIds = collect($validated['items'])->pluck('product_id')->unique()->values();
            $products = Product::whereIn('id', $productIds)->get()->keyBy('id');

            $firstProduct = $products->first();

            $businessId = $validated['business_id'] ?? $firstProduct?->business_id;
            $branchId = $validated['branch_id'] ?? $firstProduct?->branch_id;

            $customer = $this->resolveCustomer($validated);

            $subtotal = 0;
            $preparedItems = [];

            foreach ($validated['items'] as $item) {
                $product = $products->get($item['product_id']);

                if (!$product) {
                    throw ValidationException::withMessages([
                        'items' => ['One selected product was not found.'],
                    ]);
                }

                if ($product->status !== 'active' || !$product->is_available) {
                    throw ValidationException::withMessages([
                        'items' => ["Product {$product->name} is not available."],
                    ]);
                }

                $quantity = (float) $item['quantity'];
                $unitPrice = (float) $product->price;
                $lineSubtotal = round($quantity * $unitPrice, 2);

                $subtotal += $lineSubtotal;

                $preparedItems[] = [
                    'product' => $product,
                    'quantity' => $quantity,
                    'unit_price' => $unitPrice,
                    'subtotal' => $lineSubtotal,
                    'notes' => $item['notes'] ?? null,
                ];
            }

            $discountTotal = 0;
            $taxTotal = 0;
            $deliveryFee = 0;
            $grandTotal = round($subtotal - $discountTotal + $taxTotal + $deliveryFee, 2);

            $isPaid = $validated['payment_method'] !== 'unpaid';
            $orderStatus = $isPaid ? 'completed' : 'pending';
            $paymentStatus = $isPaid ? 'paid' : 'unpaid';

            $order = Order::create([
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
                'status' => $orderStatus,
                'payment_status' => $paymentStatus,
                'subtotal' => $subtotal,
                'discount_total' => $discountTotal,
                'tax_total' => $taxTotal,
                'delivery_fee' => $deliveryFee,
                'grand_total' => $grandTotal,
                'notes' => $validated['notes'] ?? null,
            ]);

            foreach ($preparedItems as $preparedItem) {
                $product = $preparedItem['product'];

                OrderItem::create([
                    'order_id' => $order->id,
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'product_sku' => $product->sku,
                    'quantity' => $preparedItem['quantity'],
                    'unit_price' => $preparedItem['unit_price'],
                    'subtotal' => $preparedItem['subtotal'],
                    'notes' => $preparedItem['notes'],
                ]);

                $stock = InventoryStock::where('product_id', $product->id)
                    ->whereNull('product_variant_id')
                    ->lockForUpdate()
                    ->first();

                if (!$stock) {
                    $stock = InventoryStock::create([
                        'business_id' => $product->business_id,
                        'branch_id' => $product->branch_id,
                        'product_id' => $product->id,
                        'product_variant_id' => null,
                        'available_qty' => 0,
                        'reserved_qty' => 0,
                        'low_stock_threshold' => 5,
                        'stock_status' => 'low_stock',
                    ]);
                }

                $previousQty = (float) $stock->available_qty;
                $newQty = $previousQty - $preparedItem['quantity'];

                if ($newQty < 0) {
                    throw ValidationException::withMessages([
                        'items' => ["Insufficient stock for {$product->name}. Available: {$previousQty}"],
                    ]);
                }

                $stock->update([
                    'available_qty' => $newQty,
                    'stock_status' => $newQty <= (float) $stock->low_stock_threshold ? 'low_stock' : 'in_stock',
                ]);

                StockMovement::create([
                    'business_id' => $product->business_id,
                    'branch_id' => $product->branch_id,
                    'product_id' => $product->id,
                    'product_variant_id' => null,
                    'movement_type' => 'sale',
                    'quantity' => $preparedItem['quantity'],
                    'previous_qty' => $previousQty,
                    'new_qty' => $newQty,
                    'reference_type' => 'order',
                    'reference_id' => $order->id,
                    'note' => "POS sale for order {$order->order_number}",
                    'created_by' => auth()->id(),
                ]);
            }

            if ($isPaid) {
                OrderPayment::create([
                    'order_id' => $order->id,
                    'created_by' => auth()->id(),
                    'payment_method' => $validated['payment_method'],
                    'amount' => $validated['amount_paid'] ?? $grandTotal,
                    'status' => 'paid',
                    'reference' => 'POS-' . Str::upper(Str::random(8)),
                    'paid_at' => now(),
                    'gateway_response' => null,
                ]);
            }

            OrderStatusHistory::create([
                'order_id' => $order->id,
                'changed_by' => auth()->id(),
                'from_status' => null,
                'to_status' => $orderStatus,
                'note' => 'POS order created.',
            ]);

            if ($customer) {
                $customer->increment('total_orders');

                if ($isPaid) {
                    $customer->increment('loyalty_points', (int) floor($grandTotal));
                    $customer->increment('total_spent', $grandTotal);
                }
            }

            return $order->load([
                'business',
                'branch',
                'customer',
                'items',
                'payments',
                'statusHistories',
            ]);
        });

        return response()->json([
            'success' => true,
            'message' => 'POS order created successfully.',
            'data' => $order,
        ], 201);
    }

    public function updateStatus(Request $request, Order $order): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in([
                'pending',
                'accepted',
                'preparing',
                'ready',
                'completed',
                'cancelled',
            ])],
            'note' => ['nullable', 'string'],
        ]);

        $oldStatus = $order->status;

        $order->update([
            'status' => $validated['status'],
        ]);

        OrderStatusHistory::create([
            'order_id' => $order->id,
            'changed_by' => auth()->id(),
            'from_status' => $oldStatus,
            'to_status' => $validated['status'],
            'note' => $validated['note'] ?? 'Order status updated.',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Order status updated successfully.',
            'data' => $order->load([
                'business',
                'branch',
                'customer',
                'items.product',
                'payments',
                'statusHistories',
            ]),
        ]);
    }

    private function resolveCustomer(array $validated): ?Customer
    {
        $name = $validated['customer_name'] ?? null;
        $phone = $validated['customer_phone'] ?? null;

        if (empty($name) && empty($phone)) {
            return null;
        }

        if (!empty($phone)) {
            $customer = Customer::firstOrCreate(
                ['phone' => $phone],
                [
                    'name' => $name ?: 'Walk-in Customer',
                    'status' => 'active',
                ]
            );

            if (!empty($name) && $customer->name !== $name) {
                $customer->update(['name' => $name]);
            }

            return $customer;
        }

        return Customer::create([
            'name' => $name,
            'phone' => null,
            'email' => null,
            'address' => null,
            'status' => 'active',
        ]);
    }

    private function generateOrderNumber(): string
    {
        do {
            $orderNumber = 'KP-' . now()->format('YmdHis') . '-' . random_int(100, 999);
        } while (Order::where('order_number', $orderNumber)->exists());

        return $orderNumber;
    }
}