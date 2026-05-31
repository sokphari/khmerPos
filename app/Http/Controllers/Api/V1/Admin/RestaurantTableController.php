<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\RestaurantTable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RestaurantTableController extends Controller
{
    public function summary(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Restaurant table summary loaded successfully.',
            'data' => [
                'summary' => [
                    'total_tables' => RestaurantTable::count(),
                    'available_tables' => RestaurantTable::where('status', 'available')->count(),
                    'unavailable_tables' => RestaurantTable::where('status', 'unavailable')->count(),
                    'reserved_tables' => RestaurantTable::where('status', 'reserved')->count(),
                    'cleaning_tables' => RestaurantTable::where('status', 'cleaning')->count(),
                    'total_capacity' => (int) RestaurantTable::sum('capacity'),
                ],
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $tables = RestaurantTable::with(['branch', 'currentOrder'])
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->string('search')->toString();

                $query->where(function ($innerQuery) use ($search) {
                    $innerQuery->where('table_code', 'like', "%{$search}%")
                        ->orWhere('table_name', 'like', "%{$search}%")
                        ->orWhere('area', 'like', "%{$search}%")
                        ->orWhere('notes', 'like', "%{$search}%");
                });
            })
            ->when($request->filled('status'), function ($query) use ($request) {
                $query->where('status', $request->string('status')->toString());
            })
            ->orderBy('area')
            ->orderBy('table_code')
            ->paginate(100);

        return response()->json([
            'success' => true,
            'message' => 'Restaurant tables loaded successfully.',
            'data' => $tables,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'branch_id' => ['nullable', 'exists:branches,id'],
            'table_code' => ['required', 'string', 'max:100'],
            'table_name' => ['required', 'string', 'max:255'],
            'area' => ['nullable', 'string', 'max:255'],
            'capacity' => ['required', 'integer', 'min:1', 'max:100'],
            'status' => ['required', Rule::in(['available', 'unavailable', 'reserved', 'cleaning'])],
            'notes' => ['nullable', 'string'],
        ]);

        $exists = RestaurantTable::where('branch_id', $validated['branch_id'] ?? null)
            ->where('table_code', $validated['table_code'])
            ->exists();

        if ($exists) {
            return response()->json([
                'success' => false,
                'message' => 'This table code already exists for the selected branch.',
                'data' => null,
            ], 422);
        }

        $table = RestaurantTable::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Restaurant table created successfully.',
            'data' => $table->load(['branch', 'currentOrder']),
        ], 201);
    }

    public function show(RestaurantTable $restaurantTable): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Restaurant table loaded successfully.',
            'data' => $restaurantTable->load(['branch', 'currentOrder', 'orders']),
        ]);
    }

    public function update(Request $request, RestaurantTable $restaurantTable): JsonResponse
    {
        $validated = $request->validate([
            'branch_id' => ['nullable', 'exists:branches,id'],
            'table_code' => ['required', 'string', 'max:100'],
            'table_name' => ['required', 'string', 'max:255'],
            'area' => ['nullable', 'string', 'max:255'],
            'capacity' => ['required', 'integer', 'min:1', 'max:100'],
            'status' => ['required', Rule::in(['available', 'unavailable', 'reserved', 'cleaning'])],
            'notes' => ['nullable', 'string'],
        ]);

        $exists = RestaurantTable::where('branch_id', $validated['branch_id'] ?? null)
            ->where('table_code', $validated['table_code'])
            ->where('id', '<>', $restaurantTable->id)
            ->exists();

        if ($exists) {
            return response()->json([
                'success' => false,
                'message' => 'This table code already exists for the selected branch.',
                'data' => null,
            ], 422);
        }

        if ($validated['status'] === 'available') {
            $validated['current_order_id'] = null;
            $validated['occupied_at'] = null;
        }

        if ($validated['status'] === 'unavailable' && !$restaurantTable->occupied_at) {
            $validated['occupied_at'] = now();
        }

        $restaurantTable->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Restaurant table updated successfully.',
            'data' => $restaurantTable->load(['branch', 'currentOrder']),
        ]);
    }

    public function destroy(RestaurantTable $restaurantTable): JsonResponse
    {
        if ($restaurantTable->status === 'unavailable') {
            return response()->json([
                'success' => false,
                'message' => 'Unavailable table cannot be deleted. Release it first.',
                'data' => null,
            ], 422);
        }

        $restaurantTable->delete();

        return response()->json([
            'success' => true,
            'message' => 'Restaurant table deleted successfully.',
            'data' => null,
        ]);
    }

    public function occupy(Request $request, RestaurantTable $restaurantTable): JsonResponse
    {
        $validated = $request->validate([
            'order_id' => ['nullable', 'exists:orders,id'],
            'notes' => ['nullable', 'string'],
        ]);

        if ($restaurantTable->status === 'unavailable') {
            return response()->json([
                'success' => false,
                'message' => 'This table is already unavailable.',
                'data' => null,
            ], 422);
        }

        $orderId = $validated['order_id'] ?? null;

        if ($orderId) {
            Order::where('id', $orderId)->update([
                'restaurant_table_id' => $restaurantTable->id,
                'table_label' => $restaurantTable->table_name,
                'status' => 'eating',
            ]);
        }

        $restaurantTable->update([
            'status' => 'unavailable',
            'current_order_id' => $orderId,
            'occupied_at' => now(),
            'notes' => $validated['notes'] ?? $restaurantTable->notes,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Table marked as unavailable.',
            'data' => $restaurantTable->load(['branch', 'currentOrder']),
        ]);
    }

    public function release(RestaurantTable $restaurantTable): JsonResponse
    {
        $restaurantTable->update([
            'status' => 'available',
            'current_order_id' => null,
            'occupied_at' => null,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Table released and marked as available.',
            'data' => $restaurantTable->load(['branch', 'currentOrder']),
        ]);
    }
}