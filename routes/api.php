<?php

use App\Http\Controllers\Api\V1\Admin\BakongPaymentController;
use App\Http\Controllers\Api\V1\Admin\BranchController;
use App\Http\Controllers\Api\V1\Admin\BusinessController;
use App\Http\Controllers\Api\V1\Admin\CategoryController;
use App\Http\Controllers\Api\V1\Admin\CustomerController;
use App\Http\Controllers\Api\V1\Admin\DashboardController;
use App\Http\Controllers\Api\V1\Admin\DeliveryController;
use App\Http\Controllers\Api\V1\Admin\ExpenseController;
use App\Http\Controllers\Api\V1\Admin\InventoryController;
use App\Http\Controllers\Api\V1\Admin\PaymentController;
use App\Http\Controllers\Api\V1\Admin\PosOrderController;
use App\Http\Controllers\Api\V1\Admin\ProductController;
use App\Http\Controllers\Api\V1\Admin\PurchaseOrderController;
use App\Http\Controllers\Api\V1\Admin\ReportController;
use App\Http\Controllers\Api\V1\Admin\RiderController;
use App\Http\Controllers\Api\V1\Admin\SettingController;
use App\Http\Controllers\Api\V1\Admin\StaffUserController;
use App\Http\Controllers\Api\V1\Admin\SupplierController;
use App\Http\Controllers\Api\V1\Admin\VendorController;
use App\Http\Controllers\Api\V1\Auth\AuthController;
use App\Http\Middleware\RoleMiddleware;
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

    Route::get('/public/settings', [SettingController::class, 'publicSettings']);

    Route::prefix('auth')->group(function () {
        Route::post('/login', [AuthController::class, 'login']);

        Route::middleware('auth:sanctum')->group(function () {
            Route::get('/me', [AuthController::class, 'me']);
            Route::post('/logout', [AuthController::class, 'logout']);
        });
    });

    Route::middleware('auth:sanctum')->prefix('admin')->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'index'])
            ->middleware(RoleMiddleware::class . ':super_admin,admin,manager,cashier,inventory_staff,delivery_manager,vendor_manager,support');

        Route::get('/reports/overview', [ReportController::class, 'overview'])
            ->middleware(RoleMiddleware::class . ':super_admin,admin,manager');

        Route::middleware(RoleMiddleware::class . ':super_admin,admin,manager,cashier')->group(function () {
            Route::post('/bakong/generate-qr', [BakongPaymentController::class, 'generateQr']);
            Route::post('/bakong/check-payment', [BakongPaymentController::class, 'checkPayment']);
        });

        Route::middleware(RoleMiddleware::class . ':super_admin,admin')->group(function () {
            Route::get('/settings', [SettingController::class, 'index']);
            Route::put('/settings/{group}', [SettingController::class, 'updateGroup']);
        });

        Route::middleware(RoleMiddleware::class . ':super_admin,admin,manager')->group(function () {
            Route::get('/expenses/summary', [ExpenseController::class, 'summary']);
            Route::apiResource('expenses', ExpenseController::class);
        });

        Route::middleware(RoleMiddleware::class . ':super_admin,admin')->group(function () {
            Route::get('/staff-users/summary', [StaffUserController::class, 'summary']);
            Route::get('/staff-users', [StaffUserController::class, 'index']);
            Route::post('/staff-users', [StaffUserController::class, 'store']);
            Route::get('/staff-users/{user}', [StaffUserController::class, 'show']);
            Route::put('/staff-users/{user}', [StaffUserController::class, 'update']);
            Route::delete('/staff-users/{user}', [StaffUserController::class, 'destroy']);

            Route::apiResource('businesses', BusinessController::class);
            Route::apiResource('branches', BranchController::class);
        });

        Route::middleware(RoleMiddleware::class . ':super_admin,admin,manager,cashier,inventory_staff,vendor_manager')->group(function () {
            Route::get('/categories', [CategoryController::class, 'index']);
            Route::get('/categories/{category}', [CategoryController::class, 'show']);

            Route::get('/products', [ProductController::class, 'index']);
            Route::get('/products/{product}', [ProductController::class, 'show']);
        });

        Route::middleware(RoleMiddleware::class . ':super_admin,admin,manager,inventory_staff,vendor_manager')->group(function () {
            Route::post('/categories', [CategoryController::class, 'store']);
            Route::put('/categories/{category}', [CategoryController::class, 'update']);
            Route::patch('/categories/{category}', [CategoryController::class, 'update']);
            Route::delete('/categories/{category}', [CategoryController::class, 'destroy']);

            Route::post('/products', [ProductController::class, 'store']);
            Route::put('/products/{product}', [ProductController::class, 'update']);
            Route::patch('/products/{product}', [ProductController::class, 'update']);
            Route::delete('/products/{product}', [ProductController::class, 'destroy']);

            Route::get('/suppliers/summary', [SupplierController::class, 'summary']);
            Route::apiResource('suppliers', SupplierController::class);

            Route::get('/purchase-orders/summary', [PurchaseOrderController::class, 'summary']);
            Route::get('/purchase-orders', [PurchaseOrderController::class, 'index']);
            Route::post('/purchase-orders', [PurchaseOrderController::class, 'store']);
            Route::get('/purchase-orders/{purchaseOrder}', [PurchaseOrderController::class, 'show']);
            Route::patch('/purchase-orders/{purchaseOrder}/status', [PurchaseOrderController::class, 'updateStatus']);
            Route::post('/purchase-orders/{purchaseOrder}/receive', [PurchaseOrderController::class, 'receive']);
            Route::delete('/purchase-orders/{purchaseOrder}', [PurchaseOrderController::class, 'destroy']);
        });

        Route::apiResource('customers', CustomerController::class)
            ->middleware(RoleMiddleware::class . ':super_admin,admin,manager,cashier,support');

        Route::middleware(RoleMiddleware::class . ':super_admin,admin,manager,vendor_manager')->group(function () {
            Route::get('/vendors/summary', [VendorController::class, 'summary']);
            Route::post('/vendors/{vendor}/approve', [VendorController::class, 'approve']);
            Route::post('/vendors/{vendor}/reject', [VendorController::class, 'reject']);
            Route::post('/vendors/{vendor}/suspend', [VendorController::class, 'suspend']);
            Route::apiResource('vendors', VendorController::class);
        });

        Route::middleware(RoleMiddleware::class . ':super_admin,admin,manager,cashier')->group(function () {
            Route::get('/pos/orders', [PosOrderController::class, 'index']);
            Route::post('/pos/orders', [PosOrderController::class, 'store']);
            Route::get('/pos/orders/{order}', [PosOrderController::class, 'show']);
            Route::patch('/pos/orders/{order}/status', [PosOrderController::class, 'updateStatus']);
        });

        Route::middleware(RoleMiddleware::class . ':super_admin,admin,manager,delivery_manager')->group(function () {
            Route::apiResource('riders', RiderController::class);

            Route::get('/delivery/summary', [DeliveryController::class, 'summary']);
            Route::get('/delivery/orders', [DeliveryController::class, 'orders']);
            Route::post('/delivery/orders/{order}/assign', [DeliveryController::class, 'assign']);
            Route::patch('/delivery/assignments/{assignment}/status', [DeliveryController::class, 'updateStatus']);
        });

        Route::middleware(RoleMiddleware::class . ':super_admin,admin,manager,cashier')->group(function () {
            Route::get('/payments/summary', [PaymentController::class, 'summary']);
            Route::get('/payments', [PaymentController::class, 'index']);
            Route::get('/payments/{payment}', [PaymentController::class, 'show']);
            Route::patch('/payments/{payment}/status', [PaymentController::class, 'updateStatus']);
        });

        Route::middleware(RoleMiddleware::class . ':super_admin,admin,manager,inventory_staff')->group(function () {
            Route::get('/inventory/stocks', [InventoryController::class, 'index']);
            Route::get('/inventory/movements', [InventoryController::class, 'movements']);
            Route::post('/inventory/stock-in', [InventoryController::class, 'stockIn']);
            Route::post('/inventory/stock-out', [InventoryController::class, 'stockOut']);
            Route::post('/inventory/adjust', [InventoryController::class, 'adjust']);
        });
    });
});