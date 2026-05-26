<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderPayment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PaymentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $payments = OrderPayment::with([
                'order.branch',
                'order.business',
                'order.items',
                'creator',
            ])
            ->when($request->filled('status'), function ($query) use ($request) {
                $query->where('status', $request->string('status')->toString());
            })
            ->when($request->filled('payment_method'), function ($query) use ($request) {
                $query->where('payment_method', $request->string('payment_method')->toString());
            })
            ->latest()
            ->paginate(50);

        return response()->json([
            'success' => true,
            'message' => 'Payments loaded successfully.',
            'data' => $payments,
        ]);
    }

    public function summary(): JsonResponse
    {
        $paidAmount = (float) OrderPayment::where('status', 'paid')->sum('amount');
        $refundedAmount = (float) OrderPayment::where('status', 'refunded')->sum('amount');

        return response()->json([
            'success' => true,
            'message' => 'Payment summary loaded successfully.',
            'data' => [
                'summary' => [
                    'total_payments' => OrderPayment::count(),
                    'paid_payments' => OrderPayment::where('status', 'paid')->count(),
                    'pending_payments' => OrderPayment::where('status', 'pending')->count(),
                    'refunded_payments' => OrderPayment::where('status', 'refunded')->count(),
                    'failed_payments' => OrderPayment::where('status', 'failed')->count(),
                    'unpaid_orders' => Order::where('payment_status', 'unpaid')->count(),
                    'paid_amount' => $paidAmount,
                    'refunded_amount' => $refundedAmount,
                    'net_amount' => $paidAmount - $refundedAmount,
                ],
            ],
        ]);
    }

    public function show(OrderPayment $payment): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Payment loaded successfully.',
            'data' => $payment->load([
                'order.business',
                'order.branch',
                'order.items',
                'creator',
            ]),
        ]);
    }

    public function updateStatus(Request $request, OrderPayment $payment): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(['paid', 'pending', 'failed', 'refunded'])],
        ]);

        $payment->update([
            'status' => $validated['status'],
        ]);

        if ($payment->order) {
            $paymentStatus = match ($validated['status']) {
                'paid' => 'paid',
                'refunded' => 'refunded',
                'failed' => 'failed',
                default => 'unpaid',
            };

            $payment->order->update([
                'payment_status' => $paymentStatus,
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Payment status updated successfully.',
            'data' => $payment->load([
                'order.business',
                'order.branch',
                'order.items',
                'creator',
            ]),
        ]);
    }
}