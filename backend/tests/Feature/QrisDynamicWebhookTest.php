<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\PaymentMethod;
use App\Services\QrisService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class QrisDynamicWebhookTest extends TestCase
{
    use RefreshDatabase;

    private const SAMPLE_STATIC_QRIS = '00020101021126570011ID.CO.GOPAY011893600811000000000102150000000000000015204581253033605802ID5911CAFE DEJAVU6005JAMBI6105361116304ABCD';

    public function test_qris_service_generates_dynamic_payload_with_amount_and_crc(): void
    {
        $service = app(QrisService::class);
        $dynamic = $service->generateDynamic(self::SAMPLE_STATIC_QRIS, 25000);

        $this->assertStringContainsString('010212', $dynamic);
        $this->assertStringContainsString('540525000', $dynamic);
        $this->assertMatchesRegularExpression('/6304[0-9A-F]{4}$/', $dynamic);
    }

    public function test_qris_payment_allocates_unique_payable_amount_and_dynamic_payload(): void
    {
        $qris = PaymentMethod::create([
            'name' => 'QRIS',
            'code' => 'qris',
            'qris_static_payload' => self::SAMPLE_STATIC_QRIS,
            'is_active' => true,
        ]);

        $order1 = Order::create([
            'order_number' => 'ORD-QRIS0001',
            'access_token_hash' => Hash::make('token-1'),
            'customer_name' => 'Pelanggan 1',
            'total_amount' => 25000,
            'status' => 'pending',
            'payment_status' => 'unpaid',
        ]);

        $order2 = Order::create([
            'order_number' => 'ORD-QRIS0002',
            'access_token_hash' => Hash::make('token-2'),
            'customer_name' => 'Pelanggan 2',
            'total_amount' => 25000,
            'status' => 'pending',
            'payment_status' => 'unpaid',
        ]);

        $res1 = $this->postJson('/api/payments', [
            'order_id' => $order1->id,
            'payment_method_id' => $qris->id,
        ])->assertCreated();

        $res2 = $this->postJson('/api/payments', [
            'order_id' => $order2->id,
            'payment_method_id' => $qris->id,
        ])->assertCreated();

        $this->assertEquals(25000, (int) $res1->json('payment.payable_amount'));
        $this->assertEquals(25001, (int) $res2->json('payment.payable_amount'));
        $this->assertStringContainsString('540525001', $res2->json('payment.qris_dynamic_payload'));
    }

    public function test_gopay_merchant_webhook_matches_amount_and_marks_order_paid(): void
    {
        config(['services.qris_webhook.secret' => 'test-secret']);

        $qris = PaymentMethod::create([
            'name' => 'QRIS',
            'code' => 'qris',
            'qris_static_payload' => self::SAMPLE_STATIC_QRIS,
            'is_active' => true,
        ]);

        $order1 = Order::create([
            'order_number' => 'ORD-MATCH001',
            'access_token_hash' => Hash::make('token-1'),
            'customer_name' => 'Ani',
            'total_amount' => 25000,
            'status' => 'pending',
            'payment_status' => 'unpaid',
        ]);

        $order2 = Order::create([
            'order_number' => 'ORD-MATCH002',
            'access_token_hash' => Hash::make('token-2'),
            'customer_name' => 'Budi',
            'total_amount' => 25000,
            'status' => 'pending',
            'payment_status' => 'unpaid',
        ]);

        $this->postJson('/api/payments', ['order_id' => $order1->id, 'payment_method_id' => $qris->id])->assertCreated();
        $this->postJson('/api/payments', ['order_id' => $order2->id, 'payment_method_id' => $qris->id])->assertCreated();

        // Reject invalid secret
        $this->postJson('/api/qris/webhook', [
            'text' => 'Anda menerima pembayaran QRIS sebesar Rp 25.001',
        ], ['X-Qris-Webhook-Secret' => 'wrong'])->assertForbidden();

        // Valid webhook matches order2 (25001) and leaves order1 (25000) unpaid
        $this->postJson('/api/qris/webhook', [
            'package_name' => 'com.gojek.merchant',
            'title' => 'Pembayaran QRIS Diterima',
            'text' => 'Anda menerima pembayaran QRIS sebesar Rp 25.001',
        ], ['X-Qris-Webhook-Secret' => 'test-secret'])
            ->assertOk()
            ->assertJson([
                'matched' => true,
                'order_number' => 'ORD-MATCH002',
                'amount' => 25001,
            ]);

        $this->assertDatabaseHas('orders', ['id' => $order2->id, 'payment_status' => 'paid']);
        $this->assertDatabaseHas('orders', ['id' => $order1->id, 'payment_status' => 'unpaid']);
    }

    public function test_customer_can_submit_manual_payment_confirmation(): void
    {
        $qris = PaymentMethod::create([
            'name' => 'QRIS',
            'code' => 'qris',
            'is_active' => true,
        ]);

        $order = Order::create([
            'order_number' => 'ORD-CONF0001',
            'access_token_hash' => Hash::make('secret-token'),
            'customer_name' => 'Citra',
            'total_amount' => 18000,
            'status' => 'pending',
            'payment_status' => 'unpaid',
        ]);

        $this->postJson('/api/payments', ['order_id' => $order->id, 'payment_method_id' => $qris->id])->assertCreated();

        $this->postJson('/api/orders/ORD-CONF0001/confirm-payment', [], [
            'X-Order-Access-Token' => 'secret-token',
        ])->assertOk();

        $this->assertNotNull($order->fresh()->payment->confirmed_by_customer_at);
    }
}
