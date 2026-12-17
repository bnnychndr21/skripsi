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
        Schema::table('payments', function (Blueprint $table) {
            $table->string('zeny_payment_id')->nullable()->index()->after('confirmed_by_customer_at');
            $table->string('zeny_attempt_id')->nullable()->after('zeny_payment_id');
            $table->timestamp('zeny_expires_at')->nullable()->after('zeny_attempt_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn([
                'zeny_payment_id',
                'zeny_attempt_id',
                'zeny_expires_at',
            ]);
        });
    }
};
