<?php

namespace App\Http\Controllers\Api;


use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;

class ProductController extends Controller
{
    public function index()
    {
        return response()->json(Product::with('category')->where('is_available', true)->get());
    }

    public function categories()
    {
        return response()->json(Category::all());
    }

    public function show($id)
    {
        return response()->json(Product::with('category')->findOrFail($id));
    }
}
