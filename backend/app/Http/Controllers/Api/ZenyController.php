<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentMethod;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;

class ZenyController extends Controller
{
    public function createQris(Request $request): JsonResponse
    {
        $request->validate([
            'order_id' => 'required|integer|exists:orders,id',
            'force_new' => 'sometimes|boolean',
        ]);

        $order = Order::with(['payment'])->findOrFail($request->order_id);
        $this->authorizeOrder($request, $order);

        if ($order->payment_status === 'paid') {
            return response()->json(['message' => 'Pesanan ini sudah dibayar.'], 422);
        }

        $secretKey = (string) config('services.zeny.secret_key');
        $baseUrl = $this->resolveBaseUrl($secretKey);

        if ($secretKey === '') {
            return response()->json(['message' => 'Konfigurasi ZENY_SECRET_KEY belum diisi.'], 500);
        }

        $existingPayment = $order->payment;
        if (
            ! $request->boolean('force_new')
            && $existingPayment?->zeny_payment_id
            && $existingPayment?->qris_dynamic_payload
            && $existingPayment->status === 'pending'
        ) {
            return response()->json([
                'qris_payload' => $existingPayment->qris_dynamic_payload,
                'zeny_payment_id' => $existingPayment->zeny_payment_id,
                'payment' => $existingPayment->load('paymentMethod'),
            ]);
        }

        $suffix = $request->boolean('force_new') ? '-'.time() : '';
        $createResponse = Http::withToken($secretKey)
            ->acceptJson()
            ->withHeaders(['Idempotency-Key' => $order->order_number.'-create'.$suffix])
            ->post($baseUrl.'/api/merchant/v1/payments', [
                'reference' => $order->order_number,
                'amount' => [
                    'value' => number_format((float) $order->total_amount, 2, '.', ''),
                    'currency' => 'IDR',
                ],
                'description' => 'Pembayaran '.$order->order_number.' - Cafe Dejavu',
                'payer' => [
                    'name' => $order->customer_name,
                ],
            ]);

        if (! $createResponse->successful()) {
            $errorMsg = data_get($createResponse->json(), 'error.message')
                ?: data_get($createResponse->json(), 'message')
                ?: 'Gagal membuat pembayaran di Zeny.';

            return response()->json([
                'message' => $errorMsg,
                'zeny_error' => $createResponse->json(),
            ], $createResponse->status() ?: 502);
        }

        $created = data_get($createResponse->json(), 'data') ?? $createResponse->json();
        $zenyPaymentId = (string) data_get($created, 'id', '');

        if ($zenyPaymentId === '') {
            return response()->json(['message' => 'ID pembayaran Zeny tidak ditemukan.'], 502);
        }

        $attemptResponse = Http::withToken($secretKey)
            ->acceptJson()
            ->withHeaders(['Idempotency-Key' => $order->order_number.'-qris'.$suffix])
            ->post($baseUrl.'/api/merchant/v1/payments/'.$zenyPaymentId.'/attempts', [
                'instrument' => 'QRIS',
            ]);

        if (! $attemptResponse->successful()) {
            $errorMsg = data_get($attemptResponse->json(), 'error.message')
                ?: data_get($attemptResponse->json(), 'message')
                ?: 'Gagal membuat QRIS di Zeny.';

            return response()->json([
                'message' => $errorMsg,
                'zeny_error' => $attemptResponse->json(),
            ], $attemptResponse->status() ?: 502);
        }

        $attempt = data_get($attemptResponse->json(), 'data') ?? $attemptResponse->json();
        $zenyAttemptId = (string) data_get($attempt, 'id', '');
        $attemptStatus = (string) data_get($attempt, 'status', 'processing');
        $qrData = (string) (data_get($attempt, 'nextAction.displayQr.data') ?? '');
        $expiresAtRaw = data_get($attempt, 'expiresAt') ?? data_get($created, 'expiresAt');

        $zenyPaymentUrl = null;
        if ($qrData === '' && $attemptStatus === 'processing') {
            $linkResponse = Http::withToken($secretKey)
                ->acceptJson()
                ->withHeaders(['Idempotency-Key' => $order->order_number.'-link'.$suffix])
                ->post($baseUrl.'/api/merchant/v1/payment-links', [
                    'name' => 'Pesanan '.$order->order_number.' - Cafe Dejavu',
                    'amount' => [
                        'value' => number_format((float) $order->total_amount, 2, '.', ''),
                        'currency' => 'IDR',
                    ],
                    'maxPayments' => 1,
                    'instruments' => ['QRIS'],
                    'reference' => $order->order_number,
                ]);

            if ($linkResponse->successful()) {
                $linkData = data_get($linkResponse->json(), 'data') ?? $linkResponse->json();
                $zenyPaymentUrl = (string) data_get($linkData, 'url', '');
                $zenyLinkId = (string) data_get($linkData, 'id', '');
                if ($zenyLinkId !== '') {
                    $zenyAttemptId = $zenyLinkId;
                }
            }
        }

        if ($qrData === '' && $attemptStatus !== 'processing' && ! $zenyPaymentUrl) {
            return response()->json([
                'message' => 'Payload QRIS tidak ditemukan pada respons Zeny.',
                'zeny_response' => $attemptResponse->json(),
            ], 502);
        }

        $expiresAt = $expiresAtRaw ? Carbon::parse($expiresAtRaw) : null;

        $zenyMethodId = PaymentMethod::where('code', 'zeny_qris')->value('id');
        if (! $zenyMethodId) {
            return response()->json(['message' => 'Metode pembayaran zeny_qris belum tersedia.'], 500);
        }

        $payment = Payment::updateOrCreate(
            ['order_id' => $order->id],
            [
                'payment_method_id' => $zenyMethodId,
                'amount' => $order->total_amount,
                'payable_amount' => $order->total_amount,
                'unique_code' => 0,
                'qris_dynamic_payload' => $qrData !== '' ? $qrData : null,
                'zeny_payment_id' => $zenyPaymentId,
                'zeny_attempt_id' => $zenyAttemptId ?: null,
                'zeny_expires_at' => $expiresAt,
                'zeny_payment_url' => $zenyPaymentUrl ?: null,
                'payment_type' => 'zeny_qris',
                'transaction_status' => $attemptStatus,
                'status' => 'pending',
            ]
        );

        return response()->json([
            'qris_payload' => $qrData !== '' ? $qrData : null,
            'payment_url' => $zenyPaymentUrl ?: null,
            'zeny_payment_id' => $zenyPaymentId,
            'payment' => $payment->load('paymentMethod'),
        ]);
    }

    public function syncStatus(Request $request, string $orderNumber): JsonResponse
    {
        $order = Order::with('payment')->where('order_number', $orderNumber)->firstOrFail();
        $this->authorizeOrder($request, $order);

        if ($order->payment_status === 'paid' || ! $order->payment?->zeny_payment_id) {
            return response()->json([
                'order_number' => $order->order_number,
                'status' => $order->status,
                'payment_status' => $order->payment_status,
                'transaction_status' => $order->payment?->transaction_status,
            ]);
        }

        $secretKey = (string) config('services.zeny.secret_key');
        $baseUrl = $this->resolveBaseUrl($secretKey);

        if ($secretKey !== '') {
            try {
                if (str_starts_with((string) $order->payment->zeny_attempt_id, 'pl_')) {
                    $linkRes = Http::withToken($secretKey)
                        ->acceptJson()
                        ->get($baseUrl.'/api/merchant/v1/payment-links/'.$order->payment->zeny_attempt_id);

                    if ($linkRes->successful()) {
                        $linkData = data_get($linkRes->json(), 'data') ?? $linkRes->json();
                        if ((int) data_get($linkData, 'paidCount', 0) >= 1) {
                            $this->applyZenyStatus($order, ['status' => 'paid'], 'payment.paid');
                            $order->refresh()->load('payment');
                        }
                    }
                }

                if ($order->payment_status !== 'paid') {
                    $response = Http::withToken($secretKey)
                        ->acceptJson()
                        ->get($baseUrl.'/api/merchant/v1/payments/'.$order->payment->zeny_payment_id);

                    if ($response->successful()) {
                        $payload = data_get($response->json(), 'data') ?? $response->json();
                        $this->applyZenyStatus($order, is_array($payload) ? $payload : []);
                        $order->refresh()->load('payment');
                    }
                }
            } catch (\Throwable) {
                // Keep returning current local state when upstream poll fails transiently.
            }
        }

        return response()->json([
            'order_number' => $order->order_number,
            'status' => $order->status,
            'payment_status' => $order->payment_status,
            'transaction_status' => $order->payment?->transaction_status,
        ]);
    }

    public function webhook(Request $request): JsonResponse
    {
        $webhookSecret = (string) config('services.zeny.webhook_secret');
        if ($webhookSecret !== '' && ! $this->verifySignature($request, $webhookSecret)) {
            return response()->json(['message' => 'Invalid webhook signature'], 403);
        }

        $eventType = (string) ($request->input('type') ?? $request->input('event') ?? '');
        $payload = data_get($request->all(), 'data.object')
            ?? data_get($request->all(), 'data')
            ?? $request->all();

        if (! is_array($payload)) {
            return response()->json(['message' => 'Invalid payload'], 422);
        }

        $zenyPaymentId = (string) ($payload['id'] ?? '');
        $reference = (string) ($payload['reference'] ?? '');

        $payment = $zenyPaymentId !== ''
            ? Payment::with('order')->where('zeny_payment_id', $zenyPaymentId)->first()
            : null;

        $order = $payment?->order ?? ($reference !== ''
            ? Order::with('payment')->where('order_number', $reference)->first()
            : null);

        if (! $order) {
            return response()->json(['message' => 'Order not found'], 404);
        }

        $this->applyZenyStatus($order, $payload, $eventType);

        return response()->json(['message' => 'Webhook processed']);
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function applyZenyStatus(Order $order, array $payload, string $eventType = ''): void
    {
        $zenyStatus = strtolower((string) ($payload['status'] ?? ''));

        $isPaid = $eventType === 'payment.paid'
            || in_array($zenyStatus, ['paid', 'succeeded', 'settled', 'completed'], true);

        $isFailed = in_array($eventType, ['payment.failed', 'payment.expired', 'payment.cancelled'], true)
            || in_array($zenyStatus, ['failed', 'expired', 'cancelled', 'canceled'], true);

        DB::transaction(function () use ($order, $isPaid, $isFailed, $zenyStatus): void {
            if ($isPaid) {
                $updates = ['payment_status' => 'paid'];
                if ($order->status === 'pending') {
                    $updates['status'] = 'processing';
                }
                $order->update($updates);
                $order->payment?->update([
                    'status' => 'verified',
                    'payment_type' => 'zeny_qris',
                    'transaction_status' => $zenyStatus !== '' ? $zenyStatus : 'paid',
                ]);
                return;
            }

            if ($isFailed && $order->payment_status !== 'paid') {
                $order->update(['payment_status' => 'failed']);
                $order->payment?->update([
                    'status' => 'rejected',
                    'transaction_status' => $zenyStatus !== '' ? $zenyStatus : 'failed',
                ]);
                return;
            }

            if ($zenyStatus !== '' && $order->payment) {
                $updates = ['transaction_status' => $zenyStatus];
                $latestQr = (string) (data_get($payload, 'latestAttempt.nextAction.displayQr.data') ?? '');
                if ($latestQr !== '' && ! $order->payment->qris_dynamic_payload) {
                    $updates['qris_dynamic_payload'] = $latestQr;
                }
                $order->payment->update($updates);
            }
        });
    }

    private function verifySignature(Request $request, string $secret): bool
    {
        $signatureHeader = (string) $request->header('Webhook-Signature', '');
        if ($signatureHeader === '') {
            return false;
        }

        $timestamp = (string) $request->header('Webhook-Timestamp', '');
        $signatureHex = $signatureHeader;

        if (str_contains($signatureHeader, 't=') && str_contains($signatureHeader, 'v1=')) {
            foreach (explode(',', $signatureHeader) as $part) {
                [$k, $v] = array_pad(explode('=', trim($part), 2), 2, '');
                if ($k === 't') {
                    $timestamp = $v;
                } elseif ($k === 'v1') {
                    $signatureHex = $v;
                }
            }
        }

        $signatureHex = preg_replace('/^sha256=/i', '', $signatureHex) ?? '';
        if ($signatureHex === '') {
            return false;
        }

        if ($timestamp !== '' && ctype_digit($timestamp) && abs(time() - (int) $timestamp) > 300) {
            return false;
        }

        $rawBody = $request->getContent();
        $signedPayload = $timestamp !== '' ? $timestamp.'.'.$rawBody : $rawBody;
        $expected = hash_hmac('sha256', $signedPayload, $secret);

        return hash_equals($expected, strtolower($signatureHex));
    }

    private function resolveBaseUrl(string $secretKey): string
    {
        $configured = trim((string) config('services.zeny.base_url', ''));
        if ($configured !== '') {
            return rtrim($configured, '/');
        }

        return str_starts_with($secretKey, 'sk_test_')
            ? 'https://snorlax.usezeny.com'
            : 'https://api.usezeny.com';
    }

    private function authorizeOrder(Request $request, Order $order): void
    {
        $token = $request->header('X-Order-Access-Token') ?: $request->bearerToken();
        abort_unless($token && Hash::check($token, $order->access_token_hash), 403, 'Invalid order access token.');
    }
}
