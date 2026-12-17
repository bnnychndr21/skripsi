<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Payment extends Model
{
    protected $fillable = [
        'order_id',
        'payment_method_id',
        'amount',
        'proof_of_payment',
        'status',
        'midtrans_order_id',
        'snap_token',
        'payment_type',
        'transaction_status',
        'qris_dynamic_payload',
        'unique_code',
        'payable_amount',
        'confirmed_by_customer_at',
        'zeny_payment_id',
        'zeny_attempt_id',
        'zeny_expires_at',
        'zeny_payment_url',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'payable_amount' => 'decimal:2',
        'confirmed_by_customer_at' => 'datetime',
        'zeny_expires_at' => 'datetime',
    ];

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    public function paymentMethod()
    {
        return $this->belongsTo(PaymentMethod::class);
    }
}
