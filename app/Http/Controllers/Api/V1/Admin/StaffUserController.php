<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;

class StaffUserController extends Controller
{
    private array $roles = [
        'super_admin',
        'admin',
        'manager',
        'cashier',
        'inventory_staff',
        'delivery_manager',
        'vendor_manager',
        'support',
    ];

    private array $statuses = [
        'active',
        'inactive',
    ];

    public function summary(): JsonResponse
    {
        $summary = [
            'total_staff' => User::count(),
            'active_staff' => Schema::hasColumn('users', 'status')
                ? User::where('status', 'active')->count()
                : User::count(),
            'inactive_staff' => Schema::hasColumn('users', 'status')
                ? User::where('status', 'inactive')->count()
                : 0,
            'admins' => Schema::hasColumn('users', 'role')
                ? User::whereIn('role', ['super_admin', 'admin'])->count()
                : 0,
            'cashiers' => Schema::hasColumn('users', 'role')
                ? User::where('role', 'cashier')->count()
                : 0,
            'managers' => Schema::hasColumn('users', 'role')
                ? User::where('role', 'manager')->count()
                : 0,
        ];

        return response()->json([
            'success' => true,
            'message' => 'Staff summary loaded successfully.',
            'data' => [
                'summary' => $summary,
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $users = User::query()
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->string('search')->toString();

                $query->where(function ($innerQuery) use ($search) {
                    if (Schema::hasColumn('users', 'name')) {
                        $innerQuery->orWhere('name', 'like', "%{$search}%");
                    }

                    if (Schema::hasColumn('users', 'email')) {
                        $innerQuery->orWhere('email', 'like', "%{$search}%");
                    }

                    if (Schema::hasColumn('users', 'phone')) {
                        $innerQuery->orWhere('phone', 'like', "%{$search}%");
                    }

                    if (Schema::hasColumn('users', 'role')) {
                        $innerQuery->orWhere('role', 'like', "%{$search}%");
                    }
                });
            })
            ->when($request->filled('role') && Schema::hasColumn('users', 'role'), function ($query) use ($request) {
                $query->where('role', $request->string('role')->toString());
            })
            ->when($request->filled('status') && Schema::hasColumn('users', 'status'), function ($query) use ($request) {
                $query->where('status', $request->string('status')->toString());
            })
            ->latest()
            ->paginate(50);

        return response()->json([
            'success' => true,
            'message' => 'Staff users loaded successfully.',
            'data' => $users,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:50', 'unique:users,phone'],
            'password' => ['required', 'string', 'min:6'],
            'role' => ['required', Rule::in($this->roles)],
            'status' => ['required', Rule::in($this->statuses)],
        ]);

        $user = new User();

        if (Schema::hasColumn('users', 'name')) {
            $user->name = $validated['name'];
        }

        if (Schema::hasColumn('users', 'first_name')) {
            $user->first_name = $validated['name'];
        }

        if (Schema::hasColumn('users', 'email')) {
            $user->email = $validated['email'];
        }

        if (Schema::hasColumn('users', 'phone')) {
            $user->phone = $validated['phone'] ?? null;
        }

        if (Schema::hasColumn('users', 'password')) {
            $user->password = Hash::make($validated['password']);
        }

        if (Schema::hasColumn('users', 'role')) {
            $user->role = $validated['role'];
        }

        if (Schema::hasColumn('users', 'status')) {
            $user->status = $validated['status'];
        }

        if (Schema::hasColumn('users', 'email_verified_at')) {
            $user->email_verified_at = now();
        }

        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'Staff user created successfully.',
            'data' => $user,
        ], 201);
    }

    public function show(User $user): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Staff user loaded successfully.',
            'data' => $user,
        ]);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user->id),
            ],
            'phone' => [
                'nullable',
                'string',
                'max:50',
                Rule::unique('users', 'phone')->ignore($user->id),
            ],
            'password' => ['nullable', 'string', 'min:6'],
            'role' => ['required', Rule::in($this->roles)],
            'status' => ['required', Rule::in($this->statuses)],
        ]);

        if (Schema::hasColumn('users', 'name')) {
            $user->name = $validated['name'];
        }

        if (Schema::hasColumn('users', 'first_name')) {
            $user->first_name = $validated['name'];
        }

        if (Schema::hasColumn('users', 'email')) {
            $user->email = $validated['email'];
        }

        if (Schema::hasColumn('users', 'phone')) {
            $user->phone = $validated['phone'] ?? null;
        }

        if (!empty($validated['password']) && Schema::hasColumn('users', 'password')) {
            $user->password = Hash::make($validated['password']);
        }

        if (Schema::hasColumn('users', 'role')) {
            $user->role = $validated['role'];
        }

        if (Schema::hasColumn('users', 'status')) {
            $user->status = $validated['status'];
        }

        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'Staff user updated successfully.',
            'data' => $user,
        ]);
    }

    public function destroy(User $user): JsonResponse
    {
        if (auth()->id() === $user->id) {
            return response()->json([
                'success' => false,
                'message' => 'You cannot delete your own account.',
                'data' => null,
            ], 422);
        }

        if (Schema::hasColumn('users', 'role') && $user->role === 'super_admin') {
            $superAdminCount = User::where('role', 'super_admin')->count();

            if ($superAdminCount <= 1) {
                return response()->json([
                    'success' => false,
                    'message' => 'At least one super admin account is required.',
                    'data' => null,
                ], 422);
            }
        }

        $user->delete();

        return response()->json([
            'success' => true,
            'message' => 'Staff user deleted successfully.',
            'data' => null,
        ]);
    }
}