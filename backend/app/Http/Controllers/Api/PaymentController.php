<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentMethod;
use App\Services\QrisService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PaymentController extends Controller
{
    public function __construct(private readonly QrisService $qrisService) {}

    public function methods(): JsonResponse
    {
        $methods = PaymentMethod::where('is_active', true)
            ->whereRaw('LOWER(code) != ?', ['midtrans'])
            ->get();

        return response()->json($methods);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'order_id' => 'required|exists:orders,id',
            'payment_method_id' => 'required|exists:payment_methods,id',
            'amount' => 'nullable|numeric',
            'proof_of_payment' => 'nullable|image|mimes:jpg,jpeg,png|max:2048',
        ]);

        $order = Order::findOrFail($request->order_id);
        $method = PaymentMethod::findOrFail($request->payment_method_id);

        $proofPath = null;
        if ($request->hasFile('proof_of_payment')) {
            $proofPath = $request->file('proof_of_payment')->store('payments', 'public');
        }

        $payment = DB::transaction(function () use ($order, $method, $proofPath): Payment {
            $baseAmount = (int) round((float) $order->total_amount);
            $uniqueCode = 0;
            $payableAmount = $baseAmount;
            $dynamicPayload = null;

            if (strtolower($method->code) === 'qris') {
                [$uniqueCode, $payableAmount] = $this->allocateUniqueAmount($baseAmount, $order->id);
                if (! empty($method->qris_static_payload)) {
                    $dynamicPayload = $this->qrisService->generateDynamic(
                        $method->qris_static_payload,
                        $payableAmount
                    );
                }
            }

            return Payment::updateOrCreate(
                ['order_id' => $order->id],
                [
                    'payment_method_id' => $method->id,
                    'amount' => $order->total_amount,
                    'payable_amount' => $payableAmount,
                    'unique_code' => $uniqueCode,
                    'qris_dynamic_payload' => $dynamicPayload,
                    'proof_of_payment' => $proofPath ?? $order->payment?->proof_of_payment,
                    'status' => 'pending',
                ]
            );
        });

        return response()->json([
            'message' => 'Payment submitted successfully',
            'payment' => $payment->load('paymentMethod'),
        ], 201);
    }

    /**
     * @return array{0: int, 1: int}
     */
    private function allocateUniqueAmount(int $baseAmount, int $orderId): array
    {
        $activeAmounts = Payment::query()
            ->where('status', 'pending')
            ->where('order_id', '!=', $orderId)
            ->where('created_at', '>=', now()->subDay())
            ->whereHas('paymentMethod', fn ($q) => $q->whereRaw('LOWER(code) = ?', ['qris']))
            ->pluck('payable_amount')
            ->map(fn ($value) => (int) round((float) $value))
            ->all();

        for ($code = 0; $code <= 199; $code++) {
            $candidate = $baseAmount + $code;
            if (! in_array($candidate, $activeAmounts, true)) {
                return [$code, $candidate];
            }
        }

        return [0, $baseAmount];
    }
}
