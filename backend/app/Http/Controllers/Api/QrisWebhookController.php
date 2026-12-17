<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use App\Services\QrisService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class QrisWebhookController extends Controller
{
    public function __construct(private readonly QrisService $qrisService) {}

    public function handle(Request $request): JsonResponse
    {
        $configuredSecret = (string) config('services.qris_webhook.secret');
        $providedSecret = (string) ($request->header('X-Qris-Webhook-Secret') ?: $request->input('secret', ''));

        if ($configuredSecret !== '' && ! hash_equals($configuredSecret, $providedSecret)) {
            return response()->json(['message' => 'Invalid webhook secret'], 403);
        }

        $request->validate([
            'package_name' => 'nullable|string|max:255',
            'title' => 'nullable|string|max:255',
            'text' => 'nullable|string|max:2000',
            'amount' => 'nullable|numeric|min:1',
            'received_at' => 'nullable|string|max:100',
        ]);

        $amount = $request->filled('amount')
            ? (int) round((float) $request->input('amount'))
            : $this->qrisService->extractAmountFromText(
                trim(($request->input('title') ?? '').' '.($request->input('text') ?? ''))
            );

        if (! $amount || $amount <= 0) {
            return response()->json([
                'matched' => false,
                'message' => 'Nominal pembayaran tidak ditemukan pada notifikasi.',
            ], 422);
        }

        $payment = Payment::query()
            ->with(['order', 'paymentMethod'])
            ->where('status', 'pending')
            ->whereHas('paymentMethod', fn ($q) => $q->whereRaw('LOWER(code) = ?', ['qris']))
            ->whereHas('order', fn ($q) => $q->where('payment_status', '!=', 'paid'))
            ->where(function ($query) use ($amount): void {
                $query->where('payable_amount', $amount)
                    ->orWhere(function ($sub) use ($amount): void {
                        $sub->whereNull('payable_amount')->where('amount', $amount);
                    });
            })
            ->latest()
            ->first();

        if (! $payment) {
            return response()->json([
                'matched' => false,
                'amount' => $amount,
                'message' => 'Tidak ada pesanan QRIS pending dengan nominal tersebut.',
            ]);
        }

        DB::transaction(function () use ($payment): void {
            $payment->update([
                'status' => 'verified',
                'payment_type' => 'qris_gopay_merchant',
                'transaction_status' => 'settlement',
            ]);

            $orderUpdates = ['payment_status' => 'paid'];
            if ($payment->order->status === 'pending') {
                $orderUpdates['status'] = 'processing';
            }

            $payment->order->update($orderUpdates);
        });

        return response()->json([
            'matched' => true,
            'order_number' => $payment->order->order_number,
            'amount' => $amount,
            'message' => 'Pembayaran QRIS berhasil diverifikasi otomatis.',
        ]);
    }

    public function confirmByCustomer(Request $request, string $orderNumber): JsonResponse
    {
        $order = Order::with('payment')->where('order_number', $orderNumber)->firstOrFail();
        $token = $request->header('X-Order-Access-Token') ?: $request->bearerToken();
        abort_unless($token && Hash::check($token, $order->access_token_hash), 403, 'Invalid order access token.');

        if ($order->payment_status === 'paid') {
            return response()->json([
                'message' => 'Pesanan sudah lunas.',
                'order' => $order->load('payment.paymentMethod'),
            ]);
        }

        $request->validate([
            'proof_of_payment' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
        ]);

        $proofPath = null;
        if ($request->hasFile('proof_of_payment')) {
            $proofPath = $request->file('proof_of_payment')->store('payments', 'public');
        }

        if ($order->payment) {
            $order->payment->update([
                'confirmed_by_customer_at' => now(),
                'proof_of_payment' => $proofPath ?? $order->payment->proof_of_payment,
            ]);
        }

        return response()->json([
            'message' => 'Konfirmasi pembayaran dikirim. Kasir akan segera memverifikasi pesanan Anda.',
            'order' => $order->fresh()->load('payment.paymentMethod'),
        ]);
    }
}
