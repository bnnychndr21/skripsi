<?php

namespace App\Http\Controllers\Api\Admin;


use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\Payment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index()
    {
        $paidOrders = Order::where('payment_status', 'paid');
        $totalOrders = Order::count();
        $totalTransactions = (clone $paidOrders)->count();
        $totalRevenue = (clone $paidOrders)->sum('total_amount');
        $pendingPayments = Payment::where('status', 'pending')->count();
        $totalMenu = Product::count();

        $recentOrders = Order::latest()->take(5)->get();

        $salesChart = Order::select(
            DB::raw('DATE(created_at) as date'),
            DB::raw('SUM(total_amount) as total')
        )
        ->where('payment_status', 'paid')
        ->groupBy('date')
        ->orderBy('date', 'desc')
        ->take(7)
        ->get();

        $topMenus = DB::table('order_items')
            ->join('menus', 'menus.id', '=', 'order_items.product_id')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('orders.payment_status', 'paid')
            ->select('menus.name', DB::raw('SUM(order_items.quantity) as quantity'))
            ->groupBy('menus.id', 'menus.name')
            ->orderByDesc('quantity')
            ->take(5)
            ->get();

        return response()->json([
            'total_orders' => $totalOrders,
            'total_transactions' => $totalTransactions,
            'total_revenue' => $totalRevenue,
            'pending_payments' => $pendingPayments,
            'total_menu' => $totalMenu,
            'recent_orders' => $recentOrders,
            'sales_chart' => $salesChart,
            'top_menus' => $topMenus,
        ]);
    }

    public function salesReport(Request $request)
    {
        $query = Order::query();
        
        if ($request->has('date_from')) {
            $query->whereDate('created_at', '>=', $request->date_from);
        }
        if ($request->has('date_to')) {
            $query->whereDate('created_at', '<=', $request->date_to);
        }

        $period = $request->query('period', 'all');
        
        if ($period === 'daily') {
            $query->whereDate('created_at', today());
        } elseif ($period === 'weekly') {
            $query->whereBetween('created_at', [today()->subWeek(), today()]);
        } elseif ($period === 'monthly') {
            $query->whereMonth('created_at', today()->month)
                  ->whereYear('created_at', today()->year);
        }

        $data = $query->get();

        return response()->json([
            'period' => $period,
            'date_from' => $request->date_from,
            'date_to' => $request->date_to,
            'total' => $data->sum('total_amount'),
            'count' => $data->count(),
            'orders' => $data,
        ]);
    }

    public function exportReport(Request $request)
    {
        $query = Order::query();
        
        if ($request->has('date_from')) {
            $query->whereDate('created_at', '>=', $request->date_from);
        }
        if ($request->has('date_to')) {
            $query->whereDate('created_at', '<=', $request->date_to);
        }

        $orders = $query->get();

        $csv = "No,Order Number,Customer Name,Table,Total,Status,Bayar,Tanggal\n";
        foreach ($orders as $idx => $order) {
            $csv .= ($idx + 1) . ','
                . $order->order_number . ','
                . '"' . $order->customer_name . '",'
                . ($order->table_number ?? '-') . ','
                . $order->total_amount . ','
                . $order->status . ','
                . $order->payment_status . ','
                . $order->created_at . "\n";
        }

        $filename = 'laporan-penjualan-' . date('Y-m-d') . '.csv';
        
        return response()->streamDownload(function () use ($csv) {
            echo $csv;
        }, $filename);
    }
}
