<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\InventoryStock;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class InventoryController extends Controller
{
    public function index(): JsonResponse
    {
        $stocks = InventoryStock::with(['business', 'branch', 'product', 'variant'])
            ->latest()
            ->paginate(30);

        return response()->json([
            'success' => true,
            'message' => 'Inventory stocks loaded successfully.',
            'data' => $stocks,
        ]);
    }

    public function movements(): JsonResponse
    {
        $movements = StockMovement::with(['product', 'variant', 'creator'])
            ->latest()
            ->paginate(50);

        return response()->json([
            'success' => true,
            'message' => 'Stock movements loaded successfully.',
            'data' => $movements,
        ]);
    }

    public function stockIn(Request $request): JsonResponse
    {
        return $this->moveStock($request, 'stock_in');
    }

    public function stockOut(Request $request): JsonResponse
    {
        return $this->moveStock($request, 'stock_out');
    }

    public function adjust(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'product_variant_id' => ['nullable', 'exists:product_variants,id'],
            'quantity' => ['required', 'numeric', 'min:0'],
            'note' => ['nullable', 'string'],
        ]);

        $product = Product::findOrFail($validated['product_id']);
        $variantId = $validated['product_variant_id'] ?? null;

        if ($variantId) {
            $variant = ProductVariant::where('product_id', $product->id)->findOrFail($variantId);
            $variantId = $variant->id;
        }

        $movement = DB::transaction(function () use ($product, $variantId, $validated) {
            $stock = InventoryStock::firstOrCreate(
                [
                    'business_id' => $product->business_id,
                    'branch_id' => $product->branch_id,
                    'product_id' => $product->id,
                    'product_variant_id' => $variantId,
                ],
                [
                    'available_qty' => 0,
                    'reserved_qty' => 0,
                    'low_stock_threshold' => 5,
                    'stock_status' => 'low_stock',
                ]
            );

            $previousQty = (float) $stock->available_qty;
            $newQty = (float) $validated['quantity'];

            $stock->update([
                'available_qty' => $newQty,
                'stock_status' => $newQty <= (float) $stock->low_stock_threshold ? 'low_stock' : 'in_stock',
            ]);

            return StockMovement::create([
                'business_id' => $product->business_id,
                'branch_id' => $product->branch_id,
                'product_id' => $product->id,
                'product_variant_id' => $variantId,
                'movement_type' => 'adjustment',
                'quantity' => $newQty,
                'previous_qty' => $previousQty,
                'new_qty' => $newQty,
                'note' => $validated['note'] ?? 'Manual stock adjustment',
                'created_by' => auth()->id(),
            ]);
        });

        return response()->json([
            'success' => true,
            'message' => 'Stock adjusted successfully.',
            'data' => $movement->load(['product', 'variant']),
        ]);
    }

    private function moveStock(Request $request, string $type): JsonResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'product_variant_id' => ['nullable', 'exists:product_variants,id'],
            'quantity' => ['required', 'numeric', 'min:0.001'],
            'note' => ['nullable', 'string'],
        ]);

        $product = Product::findOrFail($validated['product_id']);
        $variantId = $validated['product_variant_id'] ?? null;

        if ($variantId) {
            $variant = ProductVariant::where('product_id', $product->id)->findOrFail($variantId);
            $variantId = $variant->id;
        }

        $movement = DB::transaction(function () use ($product, $variantId, $validated, $type) {
            $stock = InventoryStock::firstOrCreate(
                [
                    'business_id' => $product->business_id,
                    'branch_id' => $product->branch_id,
                    'product_id' => $product->id,
                    'product_variant_id' => $variantId,
                ],
                [
                    'available_qty' => 0,
                    'reserved_qty' => 0,
                    'low_stock_threshold' => 5,
                    'stock_status' => 'low_stock',
                ]
            );

            $previousQty = (float) $stock->available_qty;
            $quantity = (float) $validated['quantity'];
            $newQty = $type === 'stock_in'
                ? $previousQty + $quantity
                : $previousQty - $quantity;

            if ($newQty < 0) {
                throw ValidationException::withMessages([
                    'quantity' => ['Insufficient stock available.'],
                ]);
            }

            $stock->update([
                'available_qty' => $newQty,
                'stock_status' => $newQty <= (float) $stock->low_stock_threshold ? 'low_stock' : 'in_stock',
            ]);

            return StockMovement::create([
                'business_id' => $product->business_id,
                'branch_id' => $product->branch_id,
                'product_id' => $product->id,
                'product_variant_id' => $variantId,
                'movement_type' => $type,
                'quantity' => $quantity,
                'previous_qty' => $previousQty,
                'new_qty' => $newQty,
                'note' => $validated['note'] ?? null,
                'created_by' => auth()->id(),
            ]);
        });

        return response()->json([
            'success' => true,
            'message' => $type === 'stock_in' ? 'Stock added successfully.' : 'Stock removed successfully.',
            'data' => $movement->load(['product', 'variant']),
        ]);
    }
}