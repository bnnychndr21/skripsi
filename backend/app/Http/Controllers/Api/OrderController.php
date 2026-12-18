<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    public function store(Request $request)
    {
        $request->validate([
            'customer_name' => 'required|string|max:255',
            'table_number' => 'nullable|string|max:50',
            'items' => 'required|array|min:1',
            'items.*.product_id' => ['required', Rule::exists('menus', 'id')->where('is_available', true)],
            'items.*.quantity' => 'required|integer|min:1|max:99',
            'notes' => 'nullable|string|max:1000',
        ], [
            'items.*.product_id.exists' => 'Menu yang dipilih sudah tidak tersedia. Silakan periksa kembali keranjang Anda.',
        ]);

        return DB::transaction(function () use ($request) {
            $orderNumber = 'ORD-'.strtoupper(Str::random(8));
            $accessToken = Str::random(64);
            $totalAmount = 0;
            $itemsData = [];

            foreach ($request->items as $item) {
                $product = Product::where('is_available', true)->findOrFail($item['product_id']);
                $subtotal = (float) $product->price * $item['quantity'];
                $totalAmount += $subtotal;

                $itemsData[] = [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'product_price' => $product->price,
                    'quantity' => $item['quantity'],
                    'price' => $product->price,
                    'subtotal' => $subtotal,
                ];
            }

            $order = Order::create([
                'order_number' => $orderNumber,
                'access_token_hash' => Hash::make($accessToken),
                'customer_name' => $request->customer_name,
                'table_number' => $request->table_number,
                'total_amount' => $totalAmount,
                'status' => 'pending',
                'payment_status' => 'unpaid',
                'notes' => $request->notes,
            ]);

            $order->orderItems()->createMany($itemsData);

            return response()->json([
                'message' => 'Order placed successfully',
                'order' => $order->load('orderItems.product', 'payment'),
                'access_token' => $accessToken,
            ], 201);
        });
    }

    public function show(Request $request, $orderNumber)
    {
        $order = $this->authorizedOrder($request, $orderNumber);

        return response()->json($order->load('orderItems.product', 'payment.paymentMethod'));
    }

    public function status(Request $request, $orderNumber)
    {
        $order = $this->authorizedOrder($request, $orderNumber);

        return response()->json([
            'order_number' => $order->order_number,
            'status' => $order->status,
            'payment_status' => $order->payment_status,
            'total_amount' => $order->total_amount,
        ]);
    }

    private function authorizedOrder(Request $request, string $orderNumber): Order
    {
        $token = $request->header('X-Order-Access-Token') ?: $request->bearerToken();
        $order = Order::where('order_number', $orderNumber)->firstOrFail();
        abort_unless($token && Hash::check($token, $order->access_token_hash), 403, 'Invalid order access token.');

        return $order;
    }
}
