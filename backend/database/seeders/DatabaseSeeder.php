<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\Role;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $adminRole = Role::updateOrCreate(
            ['name' => 'admin'],
            ['description' => 'Administrator sistem'],
        );
        $kasirRole = Role::updateOrCreate(
            ['name' => 'kasir'],
            ['description' => 'Kasir cafe'],
        );

        $upsertStaff = static function (string $email, string $legacyEmail, array $attributes): void {
            $user = User::where('email', $email)->first()
                ?? User::where('email', $legacyEmail)->first()
                ?? new User();

            $user->fill([...$attributes, 'email' => $email]);
            $user->save();
        };

        $upsertStaff('admindejavu@gmail.com', 'admin@cafedejavu.test', [
            'name' => 'Admin Cafe Dejavu',
            'password' => Hash::make('password'),
            'role' => 'admin',
            'role_id' => $adminRole->getKey(),
        ]);

        $upsertStaff('kasirdejavu@gmail.com', 'kasir@cafedejavu.test', [
            'name' => 'Kasir Cafe Dejavu',
            'password' => Hash::make('password'),
            'role' => 'kasir',
            'role_id' => $kasirRole->getKey(),
        ]);

        $makanan = Category::updateOrCreate(
            ['slug' => 'makanan'],
            ['name' => 'Makanan'],
        );
        $coffee = Category::updateOrCreate(
            ['slug' => 'coffee'],
            ['name' => 'Coffee'],
        );
        Category::updateOrCreate(
            ['slug' => 'non-coffee'],
            ['name' => 'Non Coffee'],
        );
        Category::updateOrCreate(
            ['slug' => 'snack'],
            ['name' => 'Snack'],
        );

        if ($oldMinuman = Category::where('slug', 'minuman')->first()) {
            Product::where('category_id', $oldMinuman->getKey())
                ->update(['category_id' => $coffee->getKey()]);
            $oldMinuman->delete();
        }

        Product::updateOrCreate(
            ['category_id' => $makanan->getKey(), 'name' => 'Nasi Goreng Cafe Dejavu'],
            [
                'description' => 'Nasi goreng spesial Cafe Dejavu',
                'price' => 25000,
                'is_available' => true,
            ],
        );

        Product::updateOrCreate(
            ['category_id' => $coffee->getKey(), 'name' => 'Kopi Susu Dejavu'],
            [
                'description' => 'Kopi susu khas Cafe Dejavu',
                'price' => 18000,
                'is_available' => true,
            ],
        );

        PaymentMethod::updateOrCreate(
            ['code' => 'cash'],
            ['name' => 'Tunai', 'is_active' => true],
        );

        PaymentMethod::updateOrCreate(
            ['code' => 'qris'],
            ['name' => 'QRIS', 'is_active' => false],
        );

        PaymentMethod::updateOrCreate(
            ['code' => 'midtrans'],
            ['name' => 'Pembayaran Otomatis (Midtrans)', 'is_active' => false],
        );

        PaymentMethod::updateOrCreate(
            ['code' => 'zeny_qris'],
            ['name' => 'QRIS', 'is_active' => true],
        );

        Setting::updateOrCreate(['key' => 'cafe_name'], ['value' => 'Cafe Dejavu']);
        Setting::updateOrCreate(['key' => 'cafe_address'], ['value' => 'Jl. Jambi, Jambi']);
        Setting::updateOrCreate(['key' => 'cafe_phone'], ['value' => '081234567890']);
    }
}
