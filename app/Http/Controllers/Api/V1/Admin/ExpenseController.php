<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ExpenseController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        $startDate = $request->query('start_date')
            ? now()->parse($request->query('start_date'))->startOfDay()
            : now()->startOfMonth();

        $endDate = $request->query('end_date')
            ? now()->parse($request->query('end_date'))->endOfDay()
            : now()->endOfMonth();

        $paidSales = (float) Order::whereBetween('created_at', [$startDate, $endDate])
            ->where('payment_status', 'paid')
            ->sum('grand_total');

        $paidExpenses = (float) Expense::whereBetween('expense_date', [
                $startDate->toDateString(),
                $endDate->toDateString(),
            ])
            ->where('status', 'paid')
            ->sum('amount');

        $pendingExpenses = (float) Expense::whereBetween('expense_date', [
                $startDate->toDateString(),
                $endDate->toDateString(),
            ])
            ->where('status', 'pending')
            ->sum('amount');

        $categoryTotals = Expense::select('category')
            ->selectRaw('COUNT(*) as total_count')
            ->selectRaw('SUM(amount) as total_amount')
            ->whereBetween('expense_date', [
                $startDate->toDateString(),
                $endDate->toDateString(),
            ])
            ->groupBy('category')
            ->orderByDesc('total_amount')
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Expense summary loaded successfully.',
            'data' => [
                'summary' => [
                    'start_date' => $startDate->toDateString(),
                    'end_date' => $endDate->toDateString(),
                    'paid_sales' => $paidSales,
                    'paid_expenses' => $paidExpenses,
                    'pending_expenses' => $pendingExpenses,
                    'net_profit' => $paidSales - $paidExpenses,
                    'total_expenses' => Expense::count(),
                    'paid_expense_count' => Expense::where('status', 'paid')->count(),
                    'pending_expense_count' => Expense::where('status', 'pending')->count(),
                    'cancelled_expense_count' => Expense::where('status', 'cancelled')->count(),
                ],
                'category_totals' => $categoryTotals,
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $expenses = Expense::with(['business', 'branch', 'creator'])
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->string('search')->toString();

                $query->where(function ($innerQuery) use ($search) {
                    $innerQuery->where('expense_number', 'like', "%{$search}%")
                        ->orWhere('title', 'like', "%{$search}%")
                        ->orWhere('category', 'like', "%{$search}%")
                        ->orWhere('vendor_name', 'like', "%{$search}%")
                        ->orWhere('reference', 'like', "%{$search}%");
                });
            })
            ->when($request->filled('category'), function ($query) use ($request) {
                $query->where('category', $request->string('category')->toString());
            })
            ->when($request->filled('status'), function ($query) use ($request) {
                $query->where('status', $request->string('status')->toString());
            })
            ->latest('expense_date')
            ->latest()
            ->paginate(50);

        return response()->json([
            'success' => true,
            'message' => 'Expenses loaded successfully.',
            'data' => $expenses,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'business_id' => ['nullable', 'exists:businesses,id'],
            'branch_id' => ['nullable', 'exists:branches,id'],
            'title' => ['required', 'string', 'max:255'],
            'category' => ['required', Rule::in([
                'general',
                'rent',
                'salary',
                'utilities',
                'supplies',
                'delivery',
                'marketing',
                'maintenance',
                'inventory_purchase',
                'commission',
                'tax',
                'other',
            ])],
            'amount' => ['required', 'numeric', 'min:0'],
            'payment_method' => ['required', Rule::in(['cash', 'card', 'bank_transfer', 'wallet', 'other'])],
            'status' => ['required', Rule::in(['paid', 'pending', 'cancelled'])],
            'expense_date' => ['required', 'date'],
            'vendor_name' => ['nullable', 'string', 'max:255'],
            'reference' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string'],
        ]);

        $expense = Expense::create([
            ...$validated,
            'created_by' => auth()->id(),
            'expense_number' => $this->generateExpenseNumber(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Expense created successfully.',
            'data' => $expense->load(['business', 'branch', 'creator']),
        ], 201);
    }

    public function show(Expense $expense): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Expense loaded successfully.',
            'data' => $expense->load(['business', 'branch', 'creator']),
        ]);
    }

    public function update(Request $request, Expense $expense): JsonResponse
    {
        $validated = $request->validate([
            'business_id' => ['nullable', 'exists:businesses,id'],
            'branch_id' => ['nullable', 'exists:branches,id'],
            'title' => ['required', 'string', 'max:255'],
            'category' => ['required', Rule::in([
                'general',
                'rent',
                'salary',
                'utilities',
                'supplies',
                'delivery',
                'marketing',
                'maintenance',
                'inventory_purchase',
                'commission',
                'tax',
                'other',
            ])],
            'amount' => ['required', 'numeric', 'min:0'],
            'payment_method' => ['required', Rule::in(['cash', 'card', 'bank_transfer', 'wallet', 'other'])],
            'status' => ['required', Rule::in(['paid', 'pending', 'cancelled'])],
            'expense_date' => ['required', 'date'],
            'vendor_name' => ['nullable', 'string', 'max:255'],
            'reference' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string'],
        ]);

        $expense->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Expense updated successfully.',
            'data' => $expense->load(['business', 'branch', 'creator']),
        ]);
    }

    public function destroy(Expense $expense): JsonResponse
    {
        $expense->delete();

        return response()->json([
            'success' => true,
            'message' => 'Expense deleted successfully.',
            'data' => null,
        ]);
    }

    private function generateExpenseNumber(): string
    {
        do {
            $number = 'EXP-' . now()->format('YmdHis') . '-' . Str::upper(Str::random(4));
        } while (Expense::where('expense_number', $number)->exists());

        return $number;
    }
}