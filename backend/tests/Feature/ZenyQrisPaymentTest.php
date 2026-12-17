<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\PaymentMethod;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ZenyQrisPaymentTest extends TestCase
{
    use RefreshDatabase;

    public function test_create_zeny_qris_stores_dynamic_payload_and_payment_record(): void
    {
        config([
            'services.zeny.base_url' => 'https://api.usezeny.com',
            'services.zeny.secret_key' => 'sk_test_dummy',
        ]);

        PaymentMethod::create([
            'name' => 'QRIS Otomatis (Zeny)',
            'code' => 'zeny_qris',
            'is_active' => true,
        ]);

        $order = Order::create([
            'order_number' => 'ORD-ZENY0001',
            'access_token_hash' => Hash::make('secret-token'),
            'customer_name' => 'Dewi',
            'total_amount' => 25000,
            'status' => 'pending',
            'payment_status' => 'unpaid',
        ]);

        Http::fake([
            'https://api.usezeny.com/api/merchant/v1/payments' => Http::response([
                'data' => [
                    'id' => 'pay_zeny_123',
                    'status' => 'pending',
                ],
            ], 201),
            'https://api.usezeny.com/api/merchant/v1/payments/pay_zeny_123/attempts' => Http::response([
                'data' => [
                    'id' => 'att_zeny_456',
                    'status' => 'requires_action',
                    'nextAction' => [
                        'type' => 'display_qr',
                        'displayQr' => [
                            'data' => '00020101021226610014ID.CO.ZENY.QRIS5405250006304ABCD',
                        ],
                    ],
                ],
            ], 201),
        ]);

        $this->postJson('/api/zeny/qris', ['order_id' => $order->id], [
            'X-Order-Access-Token' => 'secret-token',
        ])->assertOk()->assertJson([
            'qris_payload' => '00020101021226610014ID.CO.ZENY.QRIS5405250006304ABCD',
            'zeny_payment_id' => 'pay_zeny_123',
        ]);

        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'zeny_payment_id' => 'pay_zeny_123',
            'zeny_attempt_id' => 'att_zeny_456',
            'status' => 'pending',
        ]);
    }

    public function test_zeny_webhook_verifies_signature_and_marks_order_paid(): void
    {
        config(['services.zeny.webhook_secret' => 'whsec_test_secret']);

        $method = PaymentMethod::create([
            'name' => 'QRIS Otomatis (Zeny)',
            'code' => 'zeny_qris',
            'is_active' => true,
        ]);

        $order = Order::create([
            'order_number' => 'ORD-ZENY0002',
            'access_token_hash' => Hash::make('secret-token'),
            'customer_name' => 'Eko',
            'total_amount' => 30000,
            'status' => 'pending',
            'payment_status' => 'unpaid',
        ]);

        $order->payment()->create([
            'payment_method_id' => $method->id,
            'amount' => 30000,
            'payable_amount' => 30000,
            'status' => 'pending',
            'zeny_payment_id' => 'pay_zeny_999',
        ]);

        $body = json_encode([
            'type' => 'payment.paid',
            'data' => [
                'object' => [
                    'id' => 'pay_zeny_999',
                    'reference' => 'ORD-ZENY0002',
                    'status' => 'paid',
                ],
            ],
        ], JSON_THROW_ON_ERROR);

        $timestamp = (string) time();
        $sig = hash_hmac('sha256', $timestamp.'.'.$body, 'whsec_test_secret');

        $this->call(
            'POST',
            '/api/zeny/webhook',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_WEBHOOK_SIGNATURE' => 't='.$timestamp.',v1='.$sig,
            ],
            $body
        )->assertOk();

        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'status' => 'processing',
            'payment_status' => 'paid',
        ]);

        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'status' => 'verified',
        ]);
    }
}
