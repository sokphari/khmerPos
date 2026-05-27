<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Vendor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class VendorController extends Controller
{
    public function summary(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Vendor summary loaded successfully.',
            'data' => [
                'summary' => [
                    'total_vendors' => Vendor::count(),
                    'pending_vendors' => Vendor::where('status', 'pending')->count(),
                    'approved_vendors' => Vendor::where('status', 'approved')->count(),
                    'rejected_vendors' => Vendor::where('status', 'rejected')->count(),
                    'suspended_vendors' => Vendor::where('status', 'suspended')->count(),
                    'restaurant_vendors' => Vendor::where('store_type', 'restaurant')->count(),
                    'grocery_vendors' => Vendor::where('store_type', 'grocery')->count(),
                    'pharmacy_vendors' => Vendor::where('store_type', 'pharmacy')->count(),
                ],
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $vendors = Vendor::with(['business', 'branch'])
            ->withCount('documents')
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->string('search')->toString();

                $query->where(function ($innerQuery) use ($search) {
                    $innerQuery->where('store_name', 'like', "%{$search}%")
                        ->orWhere('owner_name', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%");
                });
            })
            ->when($request->filled('status'), function ($query) use ($request) {
                $query->where('status', $request->string('status')->toString());
            })
            ->when($request->filled('store_type'), function ($query) use ($request) {
                $query->where('store_type', $request->string('store_type')->toString());
            })
            ->latest()
            ->paginate(50);

        return response()->json([
            'success' => true,
            'message' => 'Vendors loaded successfully.',
            'data' => $vendors,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'business_id' => ['nullable', 'exists:businesses,id'],
            'branch_id' => ['nullable', 'exists:branches,id'],
            'store_name' => ['required', 'string', 'max:255'],
            'owner_name' => ['nullable', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', 'unique:vendors,slug'],
            'phone' => ['nullable', 'string', 'max:50', 'unique:vendors,phone'],
            'email' => ['nullable', 'email', 'max:255', 'unique:vendors,email'],
            'store_type' => ['required', Rule::in(['restaurant', 'grocery', 'pharmacy', 'retail', 'dark_store', 'service'])],
            'commission_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'status' => ['nullable', Rule::in(['pending', 'approved', 'rejected', 'suspended'])],
            'address' => ['nullable', 'string'],
            'logo_url' => ['nullable', 'string', 'max:1000'],
            'cover_url' => ['nullable', 'string', 'max:1000'],
            'notes' => ['nullable', 'string'],
        ]);

        $validated['slug'] = $validated['slug'] ?: Str::slug($validated['store_name']);
        $validated['commission_rate'] = $validated['commission_rate'] ?? 0;
        $validated['status'] = $validated['status'] ?? 'pending';

        if ($validated['status'] === 'approved') {
            $validated['approved_at'] = now();
        }

        $vendor = Vendor::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Vendor created successfully.',
            'data' => $vendor->load(['business', 'branch']),
        ], 201);
    }

    public function show(Vendor $vendor): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Vendor loaded successfully.',
            'data' => $vendor->load(['business', 'branch', 'documents']),
        ]);
    }

    public function update(Request $request, Vendor $vendor): JsonResponse
    {
        $validated = $request->validate([
            'business_id' => ['nullable', 'exists:businesses,id'],
            'branch_id' => ['nullable', 'exists:branches,id'],
            'store_name' => ['required', 'string', 'max:255'],
            'owner_name' => ['nullable', 'string', 'max:255'],
            'slug' => [
                'nullable',
                'string',
                'max:255',
                Rule::unique('vendors', 'slug')->ignore($vendor->id),
            ],
            'phone' => [
                'nullable',
                'string',
                'max:50',
                Rule::unique('vendors', 'phone')->ignore($vendor->id),
            ],
            'email' => [
                'nullable',
                'email',
                'max:255',
                Rule::unique('vendors', 'email')->ignore($vendor->id),
            ],
            'store_type' => ['required', Rule::in(['restaurant', 'grocery', 'pharmacy', 'retail', 'dark_store', 'service'])],
            'commission_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'status' => ['nullable', Rule::in(['pending', 'approved', 'rejected', 'suspended'])],
            'address' => ['nullable', 'string'],
            'logo_url' => ['nullable', 'string', 'max:1000'],
            'cover_url' => ['nullable', 'string', 'max:1000'],
            'notes' => ['nullable', 'string'],
        ]);

        $validated['slug'] = $validated['slug'] ?: Str::slug($validated['store_name']);
        $validated['commission_rate'] = $validated['commission_rate'] ?? 0;

        if (($validated['status'] ?? $vendor->status) === 'approved' && !$vendor->approved_at) {
            $validated['approved_at'] = now();
        }

        $vendor->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Vendor updated successfully.',
            'data' => $vendor->load(['business', 'branch']),
        ]);
    }

    public function destroy(Vendor $vendor): JsonResponse
    {
        $vendor->delete();

        return response()->json([
            'success' => true,
            'message' => 'Vendor deleted successfully.',
            'data' => null,
        ]);
    }

    public function approve(Vendor $vendor): JsonResponse
    {
        $vendor->update([
            'status' => 'approved',
            'approved_at' => now(),
            'rejected_reason' => null,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Vendor approved successfully.',
            'data' => $vendor->load(['business', 'branch']),
        ]);
    }

    public function reject(Request $request, Vendor $vendor): JsonResponse
    {
        $validated = $request->validate([
            'reason' => ['nullable', 'string'],
        ]);

        $vendor->update([
            'status' => 'rejected',
            'rejected_reason' => $validated['reason'] ?? 'Rejected by admin.',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Vendor rejected successfully.',
            'data' => $vendor->load(['business', 'branch']),
        ]);
    }

    public function suspend(Request $request, Vendor $vendor): JsonResponse
    {
        $validated = $request->validate([
            'reason' => ['nullable', 'string'],
        ]);

        $vendor->update([
            'status' => 'suspended',
            'notes' => $validated['reason'] ?? $vendor->notes,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Vendor suspended successfully.',
            'data' => $vendor->load(['business', 'branch']),
        ]);
    }
}