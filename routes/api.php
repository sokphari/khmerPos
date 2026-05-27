<?php

use App\Http\Controllers\Api\V1\Admin\BranchController;
use App\Http\Controllers\Api\V1\Admin\BusinessController;
use App\Http\Controllers\Api\V1\Admin\CategoryController;
use App\Http\Controllers\Api\V1\Admin\CustomerController;
use App\Http\Controllers\Api\V1\Admin\DashboardController;
use App\Http\Controllers\Api\V1\Admin\DeliveryController;
use App\Http\Controllers\Api\V1\Admin\InventoryController;
use App\Http\Controllers\Api\V1\Admin\PaymentController;
use App\Http\Controllers\Api\V1\Admin\PosOrderController;
use App\Http\Controllers\Api\V1\Admin\ProductController;
use App\Http\Controllers\Api\V1\Admin\ReportController;
use App\Http\Controllers\Api\V1\Admin\RiderController;
use App\Http\Controllers\Api\V1\Admin\VendorController;
use App\Http\Controllers\Api\V1\Auth\AuthController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('/health', function () {
        return response()->json([
            'success' => true,
            'message' => 'KhmerPOS API is running.',
            'data' => [
                'app' => config('app.name'),
                'environment' => app()->environment(),
            ],
        ]);
    });

    Route::prefix('auth')->group(function () {
        Route::post('/login', [AuthController::class, 'login']);

        Route::middleware('auth:sanctum')->group(function () {
            Route::get('/me', [AuthController::class, 'me']);
            Route::post('/logout', [AuthController::class, 'logout']);
        });
    });

    Route::middleware('auth:sanctum')->prefix('admin')->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'index']);
        Route::get('/reports/overview', [ReportController::class, 'overview']);

        Route::apiResource('businesses', BusinessController::class);
        Route::apiResource('branches', BranchController::class);
        Route::apiResource('categories', CategoryController::class);
        Route::apiResource('products', ProductController::class);
        Route::apiResource('customers', CustomerController::class);
        Route::apiResource('riders', RiderController::class);

        Route::get('/vendors/summary', [VendorController::class, 'summary']);
        Route::post('/vendors/{vendor}/approve', [VendorController::class, 'approve']);
        Route::post('/vendors/{vendor}/reject', [VendorController::class, 'reject']);
        Route::post('/vendors/{vendor}/suspend', [VendorController::class, 'suspend']);
        Route::apiResource('vendors', VendorController::class);

        Route::get('/pos/orders', [PosOrderController::class, 'index']);
        Route::post('/pos/orders', [PosOrderController::class, 'store']);
        Route::get('/pos/orders/{order}', [PosOrderController::class, 'show']);
        Route::patch('/pos/orders/{order}/status', [PosOrderController::class, 'updateStatus']);

        Route::get('/delivery/summary', [DeliveryController::class, 'summary']);
        Route::get('/delivery/orders', [DeliveryController::class, 'orders']);
        Route::post('/delivery/orders/{order}/assign', [DeliveryController::class, 'assign']);
        Route::patch('/delivery/assignments/{assignment}/status', [DeliveryController::class, 'updateStatus']);

        Route::get('/payments/summary', [PaymentController::class, 'summary']);
        Route::get('/payments', [PaymentController::class, 'index']);
        Route::get('/payments/{payment}', [PaymentController::class, 'show']);
        Route::patch('/payments/{payment}/status', [PaymentController::class, 'updateStatus']);

        Route::get('/inventory/stocks', [InventoryController::class, 'index']);
        Route::get('/inventory/movements', [InventoryController::class, 'movements']);
        Route::post('/inventory/stock-in', [InventoryController::class, 'stockIn']);
        Route::post('/inventory/stock-out', [InventoryController::class, 'stockOut']);
        Route::post('/inventory/adjust', [InventoryController::class, 'adjust']);
    });
});