<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Business;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class BusinessController extends Controller
{
    public function index(): JsonResponse
    {
        $businesses = Business::latest()->paginate(20);

        return response()->json([
            'success' => true,
            'message' => 'Businesses loaded successfully.',
            'data' => $businesses,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', 'unique:businesses,slug'],
            'phone' => ['nullable', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:255'],
            'address' => ['nullable', 'string'],
            'status' => ['nullable', Rule::in(['active', 'inactive'])],
        ]);

        $validated['slug'] = $validated['slug'] ?? Str::slug($validated['name']);
        $validated['status'] = $validated['status'] ?? 'active';

        if (Business::where('slug', $validated['slug'])->exists()) {
            $validated['slug'] = $validated['slug'] . '-' . Str::lower(Str::random(5));
        }

        $business = Business::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Business created successfully.',
            'data' => $business,
        ], 201);
    }

    public function show(Business $business): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Business loaded successfully.',
            'data' => $business->load('branches'),
        ]);
    }

    public function update(Request $request, Business $business): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'slug' => ['sometimes', 'nullable', 'string', 'max:255', Rule::unique('businesses', 'slug')->ignore($business->id)],
            'phone' => ['nullable', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:255'],
            'address' => ['nullable', 'string'],
            'status' => ['nullable', Rule::in(['active', 'inactive'])],
        ]);

        if (isset($validated['name']) && empty($validated['slug'])) {
            $validated['slug'] = Str::slug($validated['name']);
        }

        $business->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Business updated successfully.',
            'data' => $business,
        ]);
    }

    public function destroy(Business $business): JsonResponse
    {
        $business->delete();

        return response()->json([
            'success' => true,
            'message' => 'Business deleted successfully.',
            'data' => null,
        ]);
    }
}