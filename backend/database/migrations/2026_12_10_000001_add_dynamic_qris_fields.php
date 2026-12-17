<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('payment_methods', function (Blueprint $table) {
            $table->text('qris_static_payload')->nullable()->after('qr_image');
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->text('qris_dynamic_payload')->nullable()->after('transaction_status');
            $table->unsignedSmallInteger('unique_code')->default(0)->after('qris_dynamic_payload');
            $table->decimal('payable_amount', 12, 2)->nullable()->index()->after('unique_code');
            $table->timestamp('confirmed_by_customer_at')->nullable()->after('payable_amount');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('payment_methods', function (Blueprint $table) {
            $table->dropColumn('qris_static_payload');
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn([
                'qris_dynamic_payload',
                'unique_code',
                'payable_amount',
                'confirmed_by_customer_at',
            ]);
        });
    }
};
