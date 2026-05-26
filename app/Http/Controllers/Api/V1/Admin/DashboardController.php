<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Business;
use App\Models\Category;
use App\Models\Customer;
use App\Models\DeliveryAssignment;
use App\Models\InventoryStock;
use App\Models\Order;
use App\Models\Product;
use App\Models\Rider;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Dashboard loaded successfully.',
            'data' => [
                'stats' => [
                    'businesses' => Business::count(),
                    'branches' => Branch::count(),
                    'categories' => Category::count(),
                    'products' => Product::count(),
                    'customers' => Customer::count(),
                    'orders' => Order::count(),
                    'today_orders' => Order::whereDate('created_at', today())->count(),
                    'today_sales' => (float) Order::whereDate('created_at', today())
                        ->where('payment_status', 'paid')
                        ->sum('grand_total'),
                    'delivery_orders' => Order::where('order_type', 'delivery')->count(),
                    'active_deliveries' => DeliveryAssignment::whereIn('status', ['assigned', 'picked_up'])->count(),
                    'riders' => Rider::count(),
                    'available_riders' => Rider::where('status', 'available')->count(),
                    'low_stock_items' => InventoryStock::whereColumn('available_qty', '<=', 'low_stock_threshold')->count(),
                    'stock_movements' => StockMovement::count(),
                ],
            ],
        ]);
    }
}