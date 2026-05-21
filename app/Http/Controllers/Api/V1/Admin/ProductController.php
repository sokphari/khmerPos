<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\InventoryStock;
use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $products = Product::with(['business', 'branch', 'category', 'variants', 'stock'])
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->string('search')->toString();

                $query->where(function ($innerQuery) use ($search) {
                    $innerQuery->where('name', 'like', "%{$search}%")
                        ->orWhere('sku', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->paginate(20);

        return response()->json([
            'success' => true,
            'message' => 'Products loaded successfully.',
            'data' => $products,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'business_id' => ['nullable', 'exists:businesses,id'],
            'branch_id' => ['nullable', 'exists:branches,id'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:255'],
            'sku' => ['nullable', 'string', 'max:255', 'unique:products,sku'],
            'price' => ['required', 'numeric', 'min:0'],
            'cost_price' => ['nullable', 'numeric', 'min:0'],
            'description' => ['nullable', 'string'],
            'image_url' => ['nullable', 'string', 'max:255'],
            'is_available' => ['nullable', 'boolean'],
            'status' => ['nullable', Rule::in(['active', 'inactive'])],
            'initial_stock' => ['nullable', 'numeric', 'min:0'],
            'low_stock_threshold' => ['nullable', 'numeric', 'min:0'],
            'variants' => ['nullable', 'array'],
            'variants.*.name' => ['required_with:variants', 'string', 'max:255'],
            'variants.*.sku' => ['nullable', 'string', 'max:255'],
            'variants.*.price' => ['required_with:variants', 'numeric', 'min:0'],
        ]);

        $product = DB::transaction(function () use ($validated) {
            $variants = $validated['variants'] ?? [];
            $initialStock = $validated['initial_stock'] ?? 0;
            $lowStockThreshold = $validated['low_stock_threshold'] ?? 5;

            unset($validated['variants'], $validated['initial_stock'], $validated['low_stock_threshold']);

            $validated['cost_price'] = $validated['cost_price'] ?? 0;
            $validated['is_available'] = $validated['is_available'] ?? true;
            $validated['status'] = $validated['status'] ?? 'active';

            $product = Product::create($validated);

            InventoryStock::create([
                'business_id' => $product->business_id,
                'branch_id' => $product->branch_id,
                'product_id' => $product->id,
                'product_variant_id' => null,
                'available_qty' => $initialStock,
                'reserved_qty' => 0,
                'low_stock_threshold' => $lowStockThreshold,
                'stock_status' => $initialStock <= $lowStockThreshold ? 'low_stock' : 'in_stock',
            ]);

            foreach ($variants as $variantData) {
                $variant = ProductVariant::create([
                    'product_id' => $product->id,
                    'name' => $variantData['name'],
                    'sku' => $variantData['sku'] ?? null,
                    'price' => $variantData['price'],
                    'stock_tracking' => true,
                    'status' => 'active',
                ]);

                InventoryStock::create([
                    'business_id' => $product->business_id,
                    'branch_id' => $product->branch_id,
                    'product_id' => $product->id,
                    'product_variant_id' => $variant->id,
                    'available_qty' => 0,
                    'reserved_qty' => 0,
                    'low_stock_threshold' => $lowStockThreshold,
                    'stock_status' => 'low_stock',
                ]);
            }

            return $product->load(['business', 'branch', 'category', 'variants', 'stock']);
        });

        return response()->json([
            'success' => true,
            'message' => 'Product created successfully.',
            'data' => $product,
        ], 201);
    }

    public function show(Product $product): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Product loaded successfully.',
            'data' => $product->load(['business', 'branch', 'category', 'variants', 'stocks']),
        ]);
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $validated = $request->validate([
            'business_id' => ['nullable', 'exists:businesses,id'],
            'branch_id' => ['nullable', 'exists:branches,id'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'sku' => ['nullable', 'string', 'max:255', Rule::unique('products', 'sku')->ignore($product->id)],
            'price' => ['sometimes', 'required', 'numeric', 'min:0'],
            'cost_price' => ['nullable', 'numeric', 'min:0'],
            'description' => ['nullable', 'string'],
            'image_url' => ['nullable', 'string', 'max:255'],
            'is_available' => ['nullable', 'boolean'],
            'status' => ['nullable', Rule::in(['active', 'inactive'])],
        ]);

        $product->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Product updated successfully.',
            'data' => $product->load(['business', 'branch', 'category', 'variants', 'stock']),
        ]);
    }

    public function destroy(Product $product): JsonResponse
    {
        $product->delete();

        return response()->json([
            'success' => true,
            'message' => 'Product deleted successfully.',
            'data' => null,
        ]);
    }
}