<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrderController extends Controller
{
    public function index(): JsonResponse
    {
        $orders = Order::with('orderItems.product', 'payment.paymentMethod')->latest()->get();

        return response()->json($orders);
    }

    public function show($id): JsonResponse
    {
        $order = Order::with('orderItems.product', 'payment.paymentMethod')->findOrFail($id);

        return response()->json($order);
    }

    public function updateStatus(Request $request, $id): JsonResponse
    {
        $request->validate([
            'status' => 'required|in:pending,processing,completed,cancelled',
        ]);

        $order = Order::with('payment')->findOrFail($id);

        DB::transaction(function () use ($order, $request): void {
            $updates = ['status' => $request->status];
            if ($request->status === 'completed' && $order->payment_status === 'unpaid') {
                $updates['payment_status'] = 'paid';
                $order->payment?->update(['status' => 'verified']);
            }
            $order->update($updates);
        });

        return response()->json(['message' => 'Order status updated', 'order' => $order->fresh()->load('orderItems.product', 'payment.paymentMethod')]);
    }

    public function updatePaymentStatus(Request $request, $id): JsonResponse
    {
        $request->validate([
            'payment_status' => 'required|in:unpaid,paid,failed',
        ]);

        $order = Order::with('payment')->findOrFail($id);

        DB::transaction(function () use ($order, $request): void {
            $order->update(['payment_status' => $request->payment_status]);

            if ($order->payment) {
                $paymentRecordStatus = match ($request->payment_status) {
                    'paid' => 'verified',
                    'failed' => 'rejected',
                    default => 'pending',
                };
                $order->payment->update(['status' => $paymentRecordStatus]);
            }
        });

        return response()->json([
            'message' => 'Payment status updated',
            'order' => $order->fresh()->load('orderItems.product', 'payment.paymentMethod'),
        ]);
    }
}
