<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentMethod;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Midtrans\Config;
use Midtrans\Snap;
use Midtrans\Transaction;

class MidtransController extends Controller
{
    public function __construct()
    {
        Config::$serverKey = config('services.midtrans.server_key');
        Config::$isProduction = (bool) config('services.midtrans.is_production');
        Config::$isSanitized = (bool) config('services.midtrans.is_sanitized');
        Config::$is3ds = (bool) config('services.midtrans.is_3ds');
    }

    public function getToken(Request $request): JsonResponse
    {
        $request->validate([
            'order_id' => 'required|integer|exists:orders,id',
            'force_new' => 'sometimes|boolean',
        ]);

        $order = Order::with(['orderItems.product', 'payment'])->findOrFail($request->order_id);
        $this->authorizeOrder($request, $order);

        if ($order->payment_status === 'paid') {
            return response()->json(['message' => 'Pesanan ini sudah dibayar.'], 422);
        }

        if (empty(config('services.midtrans.server_key'))) {
            return response()->json(['message' => 'Konfigurasi Midtrans server key belum diisi.'], 500);
        }

        $existingPayment = $order->payment;
        if (
            ! $request->boolean('force_new')
            && $existingPayment?->snap_token
            && $existingPayment?->midtrans_order_id
            && $existingPayment->status === 'pending'
            && $existingPayment->transaction_status === null
        ) {
            return response()->json([
                'token' => $existingPayment->snap_token,
                'midtrans_order_id' => $existingPayment->midtrans_order_id,
            ]);
        }

        $midtransOrderId = $order->order_number.'-'.time();

        $params = [
            'transaction_details' => [
                'order_id' => $midtransOrderId,
                'gross_amount' => (int) round((float) $order->total_amount),
            ],
            'customer_details' => [
                'first_name' => $order->customer_name,
            ],
            'item_details' => $order->orderItems->map(function ($item) {
                return [
                    'id' => (string) $item->product_id,
                    'price' => (int) round((float) $item->price),
                    'quantity' => (int) $item->quantity,
                    'name' => mb_substr($item->product_name ?: ($item->product?->name ?? 'Menu Item'), 0, 50),
                ];
            })->values()->toArray(),
        ];

        try {
            $snapToken = Snap::getSnapToken($params);
            $midtransMethodId = PaymentMethod::where('code', 'midtrans')->value('id');

            if ($midtransMethodId) {
                Payment::updateOrCreate(
                    ['order_id' => $order->id],
                    [
                        'payment_method_id' => $midtransMethodId,
                        'amount' => $order->total_amount,
                        'status' => 'pending',
                        'midtrans_order_id' => $midtransOrderId,
                        'snap_token' => $snapToken,
                        'transaction_status' => null,
                    ],
                );
            }

            return response()->json([
                'token' => $snapToken,
                'midtrans_order_id' => $midtransOrderId,
            ]);
        } catch (\Throwable $e) {
            return response()->json(['message' => $e->getMessage()], 500);
        }
    }

    public function callback(Request $request): JsonResponse
    {
        $serverKey = (string) config('services.midtrans.server_key');
        $expectedSignature = hash(
            'sha512',
            $request->order_id.$request->status_code.$request->gross_amount.$serverKey
        );

        if (! hash_equals($expectedSignature, (string) $request->signature_key)) {
            return response()->json(['message' => 'Invalid signature'], 403);
        }

        $payment = Payment::with('order')
            ->where('midtrans_order_id', $request->order_id)
            ->first();

        $order = $payment?->order ?? Order::where(
            'order_number',
            preg_replace('/-\d+$/', '', (string) $request->order_id)
        )->firstOrFail();

        $this->applyMidtransStatus($order, $request->all());

        return response()->json(['message' => 'Success']);
    }

    public function syncStatus(Request $request, string $orderNumber): JsonResponse
    {
        $order = Order::with('payment')->where('order_number', $orderNumber)->firstOrFail();
        $this->authorizeOrder($request, $order);

        if ($order->payment_status === 'paid' || ! $order->payment?->midtrans_order_id) {
            return response()->json([
                'order_number' => $order->order_number,
                'status' => $order->status,
                'payment_status' => $order->payment_status,
                'transaction_status' => $order->payment?->transaction_status,
                'payment_type' => $order->payment?->payment_type,
            ]);
        }

        try {
            $statusResponse = Transaction::status($order->payment->midtrans_order_id);
            $this->applyMidtransStatus($order, (array) $statusResponse);
            $order->refresh()->load('payment');
        } catch (\Throwable $e) {
            if (! str_contains($e->getMessage(), '404')) {
                return response()->json(['message' => $e->getMessage()], 500);
            }
        }

        return response()->json([
            'order_number' => $order->order_number,
            'status' => $order->status,
            'payment_status' => $order->payment_status,
            'transaction_status' => $order->payment?->transaction_status,
            'payment_type' => $order->payment?->payment_type,
        ]);
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function applyMidtransStatus(Order $order, array $payload): void
    {
        $transactionStatus = (string) ($payload['transaction_status'] ?? '');
        $fraudStatus = (string) ($payload['fraud_status'] ?? '');
        $paymentType = isset($payload['payment_type']) ? (string) $payload['payment_type'] : null;

        $orderPaymentStatus = 'unpaid';
        $paymentRecordStatus = 'pending';

        if ($transactionStatus === 'capture') {
            if ($fraudStatus === 'challenge') {
                $orderPaymentStatus = 'unpaid';
                $paymentRecordStatus = 'pending';
            } else {
                $orderPaymentStatus = 'paid';
                $paymentRecordStatus = 'verified';
            }
        } elseif ($transactionStatus === 'settlement') {
            $orderPaymentStatus = 'paid';
            $paymentRecordStatus = 'verified';
        } elseif ($transactionStatus === 'pending') {
            $orderPaymentStatus = 'unpaid';
            $paymentRecordStatus = 'pending';
        } elseif (in_array($transactionStatus, ['deny', 'expire', 'cancel', 'failure'], true)) {
            $orderPaymentStatus = 'failed';
            $paymentRecordStatus = 'rejected';
        }

        DB::transaction(function () use ($order, $orderPaymentStatus, $paymentRecordStatus, $paymentType, $transactionStatus): void {
            $order->update(['payment_status' => $orderPaymentStatus]);

            if ($order->payment) {
                $order->payment->update([
                    'status' => $paymentRecordStatus,
                    'payment_type' => $paymentType ?? $order->payment->payment_type,
                    'transaction_status' => $transactionStatus !== '' ? $transactionStatus : $order->payment->transaction_status,
                ]);
            }
        });
    }

    private function authorizeOrder(Request $request, Order $order): void
    {
        $token = $request->header('X-Order-Access-Token') ?: $request->bearerToken();
        abort_unless($token && Hash::check($token, $order->access_token_hash), 403, 'Invalid order access token.');
    }
}
