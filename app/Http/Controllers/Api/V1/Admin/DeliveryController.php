<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\DeliveryAssignment;
use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\Rider;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class DeliveryController extends Controller
{
    public function summary(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Delivery summary loaded successfully.',
            'data' => [
                'summary' => [
                    'delivery_orders' => Order::where('order_type', 'delivery')->count(),
                    'pending_assignment' => Order::where('order_type', 'delivery')
                        ->whereDoesntHave('deliveryAssignment')
                        ->count(),
                    'assigned' => DeliveryAssignment::where('status', 'assigned')->count(),
                    'picked_up' => DeliveryAssignment::where('status', 'picked_up')->count(),
                    'delivered' => DeliveryAssignment::where('status', 'delivered')->count(),
                    'available_riders' => Rider::where('status', 'available')->count(),
                ],
            ],
        ]);
    }

    public function orders(): JsonResponse
    {
        $orders = Order::with([
                'business',
                'branch',
                'customer',
                'items',
                'payments',
                'deliveryAssignment.rider',
            ])
            ->where('order_type', 'delivery')
            ->latest()
            ->paginate(50);

        return response()->json([
            'success' => true,
            'message' => 'Delivery orders loaded successfully.',
            'data' => $orders,
        ]);
    }

    public function assign(Request $request, Order $order): JsonResponse
    {
        if ($order->order_type !== 'delivery') {
            throw ValidationException::withMessages([
                'order' => ['Only delivery orders can be assigned to riders.'],
            ]);
        }

        $validated = $request->validate([
            'rider_id' => ['required', 'exists:riders,id'],
            'pickup_address' => ['nullable', 'string'],
            'delivery_address' => ['nullable', 'string'],
            'delivery_fee' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string'],
        ]);

        $assignment = DB::transaction(function () use ($validated, $order) {
            $rider = Rider::findOrFail($validated['rider_id']);

            $deliveryFee = (float) ($validated['delivery_fee'] ?? $order->delivery_fee ?? 0);

            $order->update([
                'status' => 'assigned_to_rider',
                'delivery_fee' => $deliveryFee,
                'grand_total' => round(
                    (float) $order->subtotal
                    - (float) $order->discount_total
                    + (float) $order->tax_total
                    + $deliveryFee,
                    2
                ),
            ]);

            $assignment = DeliveryAssignment::updateOrCreate(
                ['order_id' => $order->id],
                [
                    'rider_id' => $rider->id,
                    'created_by' => auth()->id(),
                    'status' => 'assigned',
                    'pickup_address' => $validated['pickup_address'] ?? $order->branch?->address,
                    'delivery_address' => $validated['delivery_address'] ?? null,
                    'delivery_fee' => $deliveryFee,
                    'assigned_at' => now(),
                    'notes' => $validated['notes'] ?? null,
                ]
            );

            $rider->update([
                'status' => 'busy',
            ]);

            OrderStatusHistory::create([
                'order_id' => $order->id,
                'changed_by' => auth()->id(),
                'from_status' => $order->getOriginal('status'),
                'to_status' => 'assigned_to_rider',
                'note' => 'Delivery order assigned to rider.',
            ]);

            return $assignment->load(['order.items', 'order.customer', 'rider']);
        });

        return response()->json([
            'success' => true,
            'message' => 'Rider assigned successfully.',
            'data' => $assignment,
        ]);
    }

    public function updateStatus(Request $request, DeliveryAssignment $assignment): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(['assigned', 'picked_up', 'delivered', 'cancelled'])],
            'note' => ['nullable', 'string'],
        ]);

        $assignment = DB::transaction(function () use ($validated, $assignment) {
            $oldOrderStatus = $assignment->order?->status;
            $newAssignmentStatus = $validated['status'];

            $timestamps = [];

            if ($newAssignmentStatus === 'picked_up') {
                $timestamps['picked_up_at'] = now();
            }

            if ($newAssignmentStatus === 'delivered') {
                $timestamps['delivered_at'] = now();
            }

            $assignment->update([
                'status' => $newAssignmentStatus,
                ...$timestamps,
            ]);

            $orderStatus = match ($newAssignmentStatus) {
                'assigned' => 'assigned_to_rider',
                'picked_up' => 'picked_up',
                'delivered' => 'delivered',
                'cancelled' => 'cancelled',
                default => 'assigned_to_rider',
            };

            if ($assignment->order) {
                $assignment->order->update([
                    'status' => $orderStatus,
                ]);

                OrderStatusHistory::create([
                    'order_id' => $assignment->order->id,
                    'changed_by' => auth()->id(),
                    'from_status' => $oldOrderStatus,
                    'to_status' => $orderStatus,
                    'note' => $validated['note'] ?? "Delivery status changed to {$newAssignmentStatus}.",
                ]);
            }

            if ($assignment->rider && in_array($newAssignmentStatus, ['delivered', 'cancelled'], true)) {
                $assignment->rider->update([
                    'status' => 'available',
                ]);
            }

            return $assignment->load(['order.items', 'order.customer', 'rider']);
        });

        return response()->json([
            'success' => true,
            'message' => 'Delivery status updated successfully.',
            'data' => $assignment,
        ]);
    }
}