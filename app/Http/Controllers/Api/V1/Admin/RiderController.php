<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Rider;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RiderController extends Controller
{
    public function index(): JsonResponse
    {
        $riders = Rider::withCount('deliveryAssignments')
            ->latest()
            ->paginate(50);

        return response()->json([
            'success' => true,
            'message' => 'Riders loaded successfully.',
            'data' => $riders,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:50', 'unique:riders,phone'],
            'vehicle_type' => ['nullable', 'string', 'max:100'],
            'vehicle_number' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::in(['available', 'busy', 'offline', 'inactive'])],
        ]);

        $validated['status'] = $validated['status'] ?? 'available';

        $rider = Rider::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Rider created successfully.',
            'data' => $rider,
        ], 201);
    }

    public function show(Rider $rider): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Rider loaded successfully.',
            'data' => $rider->load(['deliveryAssignments.order']),
        ]);
    }

    public function update(Request $request, Rider $rider): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'phone' => [
                'sometimes',
                'required',
                'string',
                'max:50',
                Rule::unique('riders', 'phone')->ignore($rider->id),
            ],
            'vehicle_type' => ['nullable', 'string', 'max:100'],
            'vehicle_number' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::in(['available', 'busy', 'offline', 'inactive'])],
        ]);

        $rider->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Rider updated successfully.',
            'data' => $rider,
        ]);
    }

    public function destroy(Rider $rider): JsonResponse
    {
        $rider->delete();

        return response()->json([
            'success' => true,
            'message' => 'Rider deleted successfully.',
            'data' => null,
        ]);
    }
}