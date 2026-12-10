<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentMethod;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function methods()
    {
        $methods = PaymentMethod::where('is_active', true)->get();
        return response()->json($methods);
    }

    public function store(Request $request)
    {
        $request->validate([
            'order_id' => 'required|exists:orders,id',
            'payment_method_id' => 'required|exists:payment_methods,id',
            'amount' => 'required|numeric',
            'proof_of_payment' => 'nullable|image|mimes:jpg,jpeg,png|max:2048',
        ]);

        $order = Order::findOrFail($request->order_id);
        
        $proofPath = null;
        if ($request->hasFile('proof_of_payment')) {
            $proofPath = $request->file('proof_of_payment')->store('payments', 'public');
        }

        $payment = Payment::create([
            'order_id' => $order->id,
            'payment_method_id' => $request->payment_method_id,
            'amount' => $request->amount,
            'proof_of_payment' => $proofPath,
            'status' => 'pending',
        ]);

        return response()->json([
            'message' => 'Payment submitted successfully',
            'payment' => $payment,
        ], 201);
    }
}
