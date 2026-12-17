<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\PaymentMethod;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;

class PaymentMethodController extends Controller
{
    public function index()
    {
        return response()->json(PaymentMethod::all());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'code' => 'required|string|unique:payment_methods',
            'account_number' => 'nullable|string',
            'account_name' => 'nullable|string',
            'qr_image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
            'qris_static_payload' => 'nullable|string|max:2000',
            'is_active' => 'boolean',
        ]);

        if ($request->hasFile('qr_image')) {
            $data['qr_image'] = $this->storeQrImage($request->file('qr_image'));
        }

        $method = PaymentMethod::create($data);
        return response()->json(['message' => 'Payment method created', 'method' => $method], 201);
    }

    public function update(Request $request, $id)
    {
        $method = PaymentMethod::findOrFail($id);
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'code' => 'required|string|unique:payment_methods,code,' . $id,
            'account_number' => 'nullable|string',
            'account_name' => 'nullable|string',
            'qr_image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
            'qris_static_payload' => 'nullable|string|max:2000',
            'is_active' => 'boolean',
        ]);

        if ($request->hasFile('qr_image')) {
            $data['qr_image'] = $this->storeQrImage($request->file('qr_image'));
        }

        $method->update($data);
        return response()->json(['message' => 'Payment method updated', 'method' => $method]);
    }

    public function destroy($id)
    {
        PaymentMethod::findOrFail($id)->delete();
        return response()->json(['message' => 'Payment method deleted']);
    }

    private function storeQrImage(UploadedFile $image): string
    {
        $directory = public_path('storage/payment-methods');
        File::ensureDirectoryExists($directory);

        $filename = $image->hashName();
        $image->move($directory, $filename);

        return 'payment-methods/' . $filename;
    }
}
