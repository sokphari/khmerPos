<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\InventoryStock;
use App\Models\Product;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class PurchaseOrderController extends Controller
{
    public function summary(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Purchase summary loaded successfully.',
            'data' => [
                'summary' => [
                    'total_purchase_orders' => PurchaseOrder::count(),
                    'ordered_purchase_orders' => PurchaseOrder::where('status', 'ordered')->count(),
                    'received_purchase_orders' => PurchaseOrder::where('status', 'received')->count(),
                    'cancelled_purchase_orders' => PurchaseOrder::where('status', 'cancelled')->count(),
                    'total_purchase_amount' => (float) PurchaseOrder::where('status', 'received')->sum('grand_total'),
                    'pending_purchase_amount' => (float) PurchaseOrder::where('status', 'ordered')->sum('grand_total'),
                ],
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $purchaseOrders = PurchaseOrder::with(['supplier', 'business', 'branch', 'creator', 'items.product'])
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->string('search')->toString();

                $query->where(function ($innerQuery) use ($search) {
                    $innerQuery->where('po_number', 'like', "%{$search}%")
                        ->orWhere('notes', 'like', "%{$search}%")
                        ->orWhereHas('supplier', function ($supplierQuery) use ($search) {
                            $supplierQuery->where('name', 'like', "%{$search}%");
                        });
                });
            })
            ->when($request->filled('status'), function ($query) use ($request) {
                $query->where('status', $request->string('status')->toString());
            })
            ->latest('purchase_date')
            ->latest()
            ->paginate(50);

        return response()->json([
            'success' => true,
            'message' => 'Purchase orders loaded successfully.',
            'data' => $purchaseOrders,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'supplier_id' => ['nullable', 'exists:suppliers,id'],
            'business_id' => ['nullable', 'exists:businesses,id'],
            'branch_id' => ['nullable', 'exists:branches,id'],
            'purchase_date' => ['required', 'date'],
            'expected_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'exists:products,id'],
            'items.*.quantity' => ['required', 'numeric', 'min:0.001'],
            'items.*.unit_cost' => ['required', 'numeric', 'min:0'],
            'items.*.notes' => ['nullable', 'string'],
        ]);

        $purchaseOrder = DB::transaction(function () use ($validated) {
            $productIds = collect($validated['items'])->pluck('product_id')->unique()->values();
            $products = Product::whereIn('id', $productIds)->get()->keyBy('id');

            $firstProduct = $products->first();

            $businessId = $validated['business_id'] ?? $firstProduct?->business_id;
            $branchId = $validated['branch_id'] ?? $firstProduct?->branch_id;

            $subtotal = 0;
            $preparedItems = [];

            foreach ($validated['items'] as $item) {
                $product = $products->get($item['product_id']);

                if (!$product) {
                    throw ValidationException::withMessages([
                        'items' => ['One selected product was not found.'],
                    ]);
                }

                $quantity = (float) $item['quantity'];
                $unitCost = (float) $item['unit_cost'];
                $lineSubtotal = round($quantity * $unitCost, 2);

                $subtotal += $lineSubtotal;

                $preparedItems[] = [
                    'product' => $product,
                    'quantity' => $quantity,
                    'unit_cost' => $unitCost,
                    'subtotal' => $lineSubtotal,
                    'notes' => $item['notes'] ?? null,
                ];
            }

            $purchaseOrder = PurchaseOrder::create([
                'supplier_id' => $validated['supplier_id'] ?? null,
                'business_id' => $businessId,
                'branch_id' => $branchId,
                'created_by' => auth()->id(),
                'po_number' => $this->generatePurchaseOrderNumber(),
                'status' => 'ordered',
                'purchase_date' => $validated['purchase_date'],
                'expected_date' => $validated['expected_date'] ?? null,
                'subtotal' => $subtotal,
                'discount_total' => 0,
                'tax_total' => 0,
                'grand_total' => $subtotal,
                'notes' => $validated['notes'] ?? null,
            ]);

            foreach ($preparedItems as $preparedItem) {
                $product = $preparedItem['product'];

                PurchaseOrderItem::create([
                    'purchase_order_id' => $purchaseOrder->id,
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'product_sku' => $product->sku,
                    'quantity' => $preparedItem['quantity'],
                    'received_quantity' => 0,
                    'unit_cost' => $preparedItem['unit_cost'],
                    'subtotal' => $preparedItem['subtotal'],
                    'notes' => $preparedItem['notes'],
                ]);
            }

            return $purchaseOrder->load(['supplier', 'business', 'branch', 'items.product']);
        });

        return response()->json([
            'success' => true,
            'message' => 'Purchase order created successfully.',
            'data' => $purchaseOrder,
        ], 201);
    }

    public function show(PurchaseOrder $purchaseOrder): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Purchase order loaded successfully.',
            'data' => $purchaseOrder->load(['supplier', 'business', 'branch', 'creator', 'items.product']),
        ]);
    }

    public function receive(PurchaseOrder $purchaseOrder): JsonResponse
    {
        if ($purchaseOrder->status === 'received') {
            return response()->json([
                'success' => false,
                'message' => 'This purchase order is already received.',
                'data' => null,
            ], 422);
        }

        if ($purchaseOrder->status === 'cancelled') {
            return response()->json([
                'success' => false,
                'message' => 'Cancelled purchase order cannot be received.',
                'data' => null,
            ], 422);
        }

        $purchaseOrder = DB::transaction(function () use ($purchaseOrder) {
            $purchaseOrder->load(['items.product']);

            foreach ($purchaseOrder->items as $item) {
                $product = $item->product;

                if (!$product) {
                    continue;
                }

                $businessId = $purchaseOrder->business_id ?? $product->business_id;
                $branchId = $purchaseOrder->branch_id ?? $product->branch_id;

                $stock = InventoryStock::where('product_id', $product->id)
                    ->whereNull('product_variant_id')
                    ->lockForUpdate()
                    ->first();

                if (!$stock) {
                    $stock = InventoryStock::create([
                        'business_id' => $businessId,
                        'branch_id' => $branchId,
                        'product_id' => $product->id,
                        'product_variant_id' => null,
                        'available_qty' => 0,
                        'reserved_qty' => 0,
                        'low_stock_threshold' => 5,
                        'stock_status' => 'low_stock',
                    ]);
                }

                $previousQty = (float) $stock->available_qty;
                $receivedQty = (float) $item->quantity;
                $newQty = $previousQty + $receivedQty;

                $stock->update([
                    'available_qty' => $newQty,
                    'stock_status' => $newQty <= (float) $stock->low_stock_threshold ? 'low_stock' : 'in_stock',
                ]);

                $item->update([
                    'received_quantity' => $receivedQty,
                ]);

                StockMovement::create([
                    'business_id' => $businessId,
                    'branch_id' => $branchId,
                    'product_id' => $product->id,
                    'product_variant_id' => null,
                    'movement_type' => 'purchase',
                    'quantity' => $receivedQty,
                    'previous_qty' => $previousQty,
                    'new_qty' => $newQty,
                    'reference_type' => 'purchase_order',
                    'reference_id' => $purchaseOrder->id,
                    'note' => "Purchase received for {$purchaseOrder->po_number}",
                    'created_by' => auth()->id(),
                ]);
            }

            $purchaseOrder->update([
                'status' => 'received',
                'received_at' => now(),
            ]);

            return $purchaseOrder->load(['supplier', 'business', 'branch', 'items.product']);
        });

        return response()->json([
            'success' => true,
            'message' => 'Purchase order received and stock updated successfully.',
            'data' => $purchaseOrder,
        ]);
    }

    public function updateStatus(Request $request, PurchaseOrder $purchaseOrder): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(['ordered', 'cancelled'])],
        ]);

        if ($purchaseOrder->status === 'received') {
            return response()->json([
                'success' => false,
                'message' => 'Received purchase order status cannot be changed.',
                'data' => null,
            ], 422);
        }

        $purchaseOrder->update([
            'status' => $validated['status'],
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Purchase order status updated successfully.',
            'data' => $purchaseOrder->load(['supplier', 'business', 'branch', 'items.product']),
        ]);
    }

    public function destroy(PurchaseOrder $purchaseOrder): JsonResponse
    {
        if ($purchaseOrder->status === 'received') {
            return response()->json([
                'success' => false,
                'message' => 'Received purchase order cannot be deleted.',
                'data' => null,
            ], 422);
        }

        $purchaseOrder->delete();

        return response()->json([
            'success' => true,
            'message' => 'Purchase order deleted successfully.',
            'data' => null,
        ]);
    }

    private function generatePurchaseOrderNumber(): string
    {
        do {
            $number = 'PO-' . now()->format('YmdHis') . '-' . Str::upper(Str::random(4));
        } while (PurchaseOrder::where('po_number', $number)->exists());

        return $number;
    }
}