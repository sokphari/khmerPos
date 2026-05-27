<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\DeliveryAssignment;
use App\Models\InventoryStock;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderPayment;
use App\Models\Product;
use App\Models\Rider;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    public function overview(Request $request): JsonResponse
    {
        $days = (int) $request->query('days', 7);

        if ($days < 1) {
            $days = 7;
        }

        if ($days > 90) {
            $days = 90;
        }

        $startDate = now()->subDays($days - 1)->startOfDay();
        $endDate = now()->endOfDay();

        $paidOrdersQuery = Order::whereBetween('created_at', [$startDate, $endDate])
            ->where('payment_status', 'paid');

        $allOrdersQuery = Order::whereBetween('created_at', [$startDate, $endDate]);

        $todayPaidOrdersQuery = Order::whereDate('created_at', today())
            ->where('payment_status', 'paid');

        $dailySales = Order::selectRaw('DATE(created_at) as report_date')
            ->selectRaw('COUNT(*) as total_orders')
            ->selectRaw('SUM(CASE WHEN payment_status = "paid" THEN grand_total ELSE 0 END) as paid_sales')
            ->whereBetween('created_at', [$startDate, $endDate])
            ->groupByRaw('DATE(created_at)')
            ->orderBy('report_date')
            ->get();

        $topProducts = OrderItem::select('product_id', 'product_name')
            ->selectRaw('SUM(quantity) as total_qty')
            ->selectRaw('SUM(subtotal) as total_sales')
            ->whereBetween('created_at', [$startDate, $endDate])
            ->groupBy('product_id', 'product_name')
            ->orderByDesc('total_qty')
            ->limit(10)
            ->get();

        $paymentMethods = OrderPayment::select('payment_method')
            ->selectRaw('COUNT(*) as total_count')
            ->selectRaw('SUM(amount) as total_amount')
            ->whereBetween('created_at', [$startDate, $endDate])
            ->groupBy('payment_method')
            ->orderByDesc('total_amount')
            ->get();

        $lowStockItems = InventoryStock::with(['product', 'branch'])
            ->whereColumn('available_qty', '<=', 'low_stock_threshold')
            ->orderBy('available_qty')
            ->limit(20)
            ->get();

        $recentOrders = Order::with(['branch', 'customer', 'items', 'payments'])
            ->latest()
            ->limit(10)
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Report overview loaded successfully.',
            'data' => [
                'range' => [
                    'days' => $days,
                    'start_date' => $startDate->toDateTimeString(),
                    'end_date' => $endDate->toDateTimeString(),
                ],
                'summary' => [
                    'total_orders' => (clone $allOrdersQuery)->count(),
                    'paid_orders' => (clone $paidOrdersQuery)->count(),
                    'unpaid_orders' => (clone $allOrdersQuery)->where('payment_status', 'unpaid')->count(),
                    'cancelled_orders' => (clone $allOrdersQuery)->where('status', 'cancelled')->count(),
                    'gross_sales' => (float) (clone $paidOrdersQuery)->sum('grand_total'),
                    'today_orders' => Order::whereDate('created_at', today())->count(),
                    'today_sales' => (float) $todayPaidOrdersQuery->sum('grand_total'),
                    'products' => Product::count(),
                    'low_stock_items' => InventoryStock::whereColumn('available_qty', '<=', 'low_stock_threshold')->count(),
                    'delivery_orders' => Order::where('order_type', 'delivery')->count(),
                    'active_deliveries' => DeliveryAssignment::whereIn('status', ['assigned', 'picked_up'])->count(),
                    'available_riders' => Rider::where('status', 'available')->count(),
                ],
                'daily_sales' => $dailySales,
                'top_products' => $topProducts,
                'payment_methods' => $paymentMethods,
                'low_stock_items' => $lowStockItems,
                'recent_orders' => $recentOrders,
            ],
        ]);
    }
}