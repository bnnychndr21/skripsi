<?php

use App\Http\Controllers\Api\Admin\CategoryController;
use App\Http\Controllers\Api\Admin\DashboardController;
use App\Http\Controllers\Api\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Api\Admin\PaymentMethodController;
use App\Http\Controllers\Api\Admin\ProductController as AdminProductController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\MidtransController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\QrisWebhookController;
use App\Http\Controllers\Api\ZenyController;
use Illuminate\Support\Facades\Route;

Route::post('/auth/login', [AuthController::class, 'login']);
Route::post('/auth/register', [AuthController::class, 'register']);

Route::get('/categories', [ProductController::class, 'categories']);
Route::get('/products', [ProductController::class, 'index']);
Route::get('/products/{id}', [ProductController::class, 'show']);
Route::get('/payment-methods', [PaymentController::class, 'methods']);

Route::post('/orders', [OrderController::class, 'store']);
Route::get('/orders/{orderNumber}', [OrderController::class, 'show']);
Route::get('/orders/{orderNumber}/status', [OrderController::class, 'status']);
Route::post('/orders/{orderNumber}/confirm-payment', [QrisWebhookController::class, 'confirmByCustomer']);
Route::post('/payments', [PaymentController::class, 'store']);
Route::post('/qris/webhook', [QrisWebhookController::class, 'handle']);

Route::post('/midtrans/token', [MidtransController::class, 'getToken']);
Route::post('/midtrans/status/{orderNumber}', [MidtransController::class, 'syncStatus']);
Route::post('/midtrans/callback', [MidtransController::class, 'callback']);

Route::post('/zeny/qris', [ZenyController::class, 'createQris']);
Route::post('/zeny/status/{orderNumber}', [ZenyController::class, 'syncStatus']);
Route::post('/zeny/webhook', [ZenyController::class, 'webhook']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    Route::prefix('cashier')->group(function () {
        Route::get('/orders', [AdminOrderController::class, 'index']);
        Route::get('/orders/{id}', [AdminOrderController::class, 'show']);
        Route::patch('/orders/{id}/status', [AdminOrderController::class, 'updateStatus']);
        Route::patch('/orders/{id}/payment-status', [AdminOrderController::class, 'updatePaymentStatus']);
    });

    Route::middleware('admin')->prefix('admin')->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'index']);
        Route::get('/dashboard/sales-chart', [DashboardController::class, 'index']);
        Route::get('/dashboard/top-products', [DashboardController::class, 'index']);

        Route::apiResource('products', AdminProductController::class);
        Route::apiResource('categories', CategoryController::class);
        Route::post('/payment-methods/preview-qris', [PaymentMethodController::class, 'previewQris']);
        Route::apiResource('payment-methods', PaymentMethodController::class);

        Route::get('/orders', [AdminOrderController::class, 'index']);
        Route::get('/orders/{id}', [AdminOrderController::class, 'show']);
        Route::patch('/orders/{id}/status', [AdminOrderController::class, 'updateStatus']);
        Route::patch('/orders/{id}/payment-status', [AdminOrderController::class, 'updatePaymentStatus']);

        Route::get('/reports/sales', [DashboardController::class, 'salesReport']);
        Route::get('/reports/sales/export', [DashboardController::class, 'exportReport']);
    });
});
