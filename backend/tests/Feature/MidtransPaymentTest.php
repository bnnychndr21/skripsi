<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentMethod;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class MidtransPaymentTest extends TestCase
{
    use RefreshDatabase;

    public function test_token_endpoint_requires_valid_order_access_token(): void
    {
        $order = Order::create([
            'order_number' => 'ORD-TEST1234',
            'access_token_hash' => Hash::make('secret-token'),
            'customer_name' => 'Budi',
            'total_amount' => 25000,
            'status' => 'pending',
            'payment_status' => 'unpaid',
        ]);

        $this->postJson('/api/midtrans/token', ['order_id' => $order->id])
            ->assertForbidden();
    }

    public function test_callback_rejects_invalid_signature(): void
    {
        config(['services.midtrans.server_key' => 'test-server-key']);

        $this->postJson('/api/midtrans/callback', [
            'order_id' => 'ORD-TEST1234-1700000000',
            'status_code' => '200',
            'gross_amount' => '25000.00',
            'signature_key' => 'invalid-signature',
            'transaction_status' => 'settlement',
        ])->assertForbidden();
    }

    public function test_callback_marks_order_paid_and_payment_verified_on_settlement(): void
    {
        config(['services.midtrans.server_key' => 'test-server-key']);

        $method = PaymentMethod::create([
            'name' => 'Pembayaran Otomatis (Midtrans)',
            'code' => 'midtrans',
            'is_active' => true,
        ]);

        $order = Order::create([
            'order_number' => 'ORD-ABCD1234',
            'access_token_hash' => Hash::make('secret-token'),
            'customer_name' => 'Siti',
            'total_amount' => 43000,
            'status' => 'pending',
            'payment_status' => 'unpaid',
        ]);

        $midtransOrderId = 'ORD-ABCD1234-1700000000';
        $payment = Payment::create([
            'order_id' => $order->id,
            'payment_method_id' => $method->id,
            'amount' => 43000,
            'status' => 'pending',
            'midtrans_order_id' => $midtransOrderId,
            'snap_token' => 'snap-token-123',
        ]);

        $signature = hash('sha512', $midtransOrderId.'200'.'43000.00'.'test-server-key');

        $this->postJson('/api/midtrans/callback', [
            'order_id' => $midtransOrderId,
            'status_code' => '200',
            'gross_amount' => '43000.00',
            'signature_key' => $signature,
            'transaction_status' => 'settlement',
            'payment_type' => 'qris',
        ])->assertOk();

        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'payment_status' => 'paid',
        ]);

        $this->assertDatabaseHas('payments', [
            'id' => $payment->id,
            'status' => 'verified',
            'payment_type' => 'qris',
            'transaction_status' => 'settlement',
        ]);
    }

    public function test_callback_marks_order_failed_on_expire(): void
    {
        config(['services.midtrans.server_key' => 'test-server-key']);

        $method = PaymentMethod::create([
            'name' => 'Pembayaran Otomatis (Midtrans)',
            'code' => 'midtrans',
            'is_active' => true,
        ]);

        $order = Order::create([
            'order_number' => 'ORD-EXPI9999',
            'access_token_hash' => Hash::make('secret-token'),
            'customer_name' => 'Andi',
            'total_amount' => 18000,
            'status' => 'pending',
            'payment_status' => 'unpaid',
        ]);

        $midtransOrderId = 'ORD-EXPI9999-1700000001';
        $payment = Payment::create([
            'order_id' => $order->id,
            'payment_method_id' => $method->id,
            'amount' => 18000,
            'status' => 'pending',
            'midtrans_order_id' => $midtransOrderId,
        ]);

        $signature = hash('sha512', $midtransOrderId.'202'.'18000.00'.'test-server-key');

        $this->postJson('/api/midtrans/callback', [
            'order_id' => $midtransOrderId,
            'status_code' => '202',
            'gross_amount' => '18000.00',
            'signature_key' => $signature,
            'transaction_status' => 'expire',
            'payment_type' => 'bank_transfer',
        ])->assertOk();

        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'payment_status' => 'failed',
        ]);

        $this->assertDatabaseHas('payments', [
            'id' => $payment->id,
            'status' => 'rejected',
            'transaction_status' => 'expire',
        ]);
    }

    public function test_sync_status_requires_valid_order_access_token(): void
    {
        Order::create([
            'order_number' => 'ORD-SYNC1234',
            'access_token_hash' => Hash::make('secret-token'),
            'customer_name' => 'Rina',
            'total_amount' => 25000,
            'status' => 'pending',
            'payment_status' => 'unpaid',
        ]);

        $this->postJson('/api/midtrans/status/ORD-SYNC1234')
            ->assertForbidden();
    }
}
