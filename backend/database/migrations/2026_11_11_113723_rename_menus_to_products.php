<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('menus')) {
            Schema::rename('menus', 'products');
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('products')) {
            Schema::rename('products', 'menus');
        }
    }
};
