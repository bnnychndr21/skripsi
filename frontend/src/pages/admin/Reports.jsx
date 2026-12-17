import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import { Link } from 'react-router-dom';

export default function AdminReports() {
  const [orders, setOrders] = useState([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchOrders = async () => {
    try {
      const res = await api.get('/admin/orders');
      setOrders(res.data);
      setLoading(false);
    } catch (error) {
      console.error(error);
      setLoading(false);
    }
  };

  const filteredOrders = orders.filter(order => {
    if (!startDate && !endDate) return true;
    const orderDate = new Date(order.created_at);
    if (startDate) {
      const start = new Date(`${startDate}T00:00:00`);
      if (orderDate < start) return false;
    }
    if (endDate) {
      const end = new Date(`${endDate}T23:59:59.999`);
      if (orderDate > end) return false;
    }
    return true;
  });

  const paidOrders = filteredOrders.filter(o => o.payment_status === 'paid');
  const totalRevenue = paidOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);

  const totalTransactions = paidOrders.length;
  const avgTransaction = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

  const handleExportCSV = () => {
    const csv = [
      ['No. Pesanan', 'Pemesan', 'Total', 'Status Bayar', 'Tanggal'],
      ...filteredOrders.map(o => [
        o.order_number,
        o.customer_name,
        o.total_amount,
        o.payment_status,
        new Date(o.created_at).toLocaleDateString('id-ID')
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-penjualan-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-950 p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-100">Laporan Penjualan</h1>
          <p className="text-slate-400 text-sm mt-1">Lihat statistik pendapatan dan transaksi</p>
        </div>
        <Link to="/admin" className="bg-slate-700 text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-slate-600 transition shadow-lg">
          ← Kembali
        </Link>
      </div>

      <div className="bg-slate-900 p-6 rounded-2xl shadow-xl border border-slate-800 mb-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div>
            <label className="block text-slate-400 text-sm font-semibold mb-3">Dari Tanggal</label>
            <input 
              type="date" 
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-slate-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition"
            />
          </div>
          <div>
            <label className="block text-slate-400 text-sm font-semibold mb-3">Hingga Tanggal</label>
            <input 
              type="date" 
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-slate-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition"
            />
          </div>
        </div>

        <div className="flex gap-4 mb-8">
          <button 
            onClick={handleExportCSV}
            className="flex-1 bg-amber-600 hover:bg-amber-500 text-white px-6 py-3 rounded-xl font-semibold transition shadow-lg flex items-center justify-center gap-2"
          >
            Export CSV
          </button>
          <button 
            onClick={handlePrint}
            className="flex-1 bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-xl font-semibold transition shadow-lg flex items-center justify-center gap-2"
          >
            Cetak Laporan
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#f3ede9] border border-[#e8dfd8] p-5 rounded-2xl">
            <p className="text-[#766559] text-sm font-semibold mb-2">Total Pendapatan</p>
            <p className="text-3xl font-bold text-[#5d4331]">Rp {totalRevenue.toLocaleString('id-ID')}</p>
          </div>
          <div className="bg-[#edf2f5] border border-[#dce6eb] p-5 rounded-2xl">
            <p className="text-[#607985] text-sm font-semibold mb-2">Total Transaksi</p>
            <p className="text-3xl font-bold text-[#365a6a]">{totalTransactions}</p>
          </div>
          <div className="bg-[#f3eef5] border border-[#e7ddec] p-5 rounded-2xl">
            <p className="text-[#796584] text-sm font-semibold mb-2">Rata-rata Transaksi</p>
            <p className="text-3xl font-bold text-[#654d74]">Rp {avgTransaction.toLocaleString('id-ID')}</p>
          </div>
        </div>
      </div>

      <div className="bg-slate-900 rounded-2xl shadow-xl border border-slate-800 overflow-x-auto">
        <div className="p-6 border-b border-slate-800">
          <h2 className="text-xl font-bold text-slate-100">Detail Transaksi</h2>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-800 text-slate-200">
              <th className="p-4 font-semibold">No. Pesanan</th>
              <th className="p-4 font-semibold">Pemesan</th>
              <th className="p-4 font-semibold">Total</th>
              <th className="p-4 font-semibold">Status Bayar</th>
              <th className="p-4 font-semibold">Tanggal</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.length > 0 ? filteredOrders.map(order => (
              <tr key={order.id} className="border-b border-slate-800 hover:bg-slate-800/50 transition">
                <td className="p-4 font-bold text-primary-400">{order.order_number}</td>
                <td className="p-4 text-slate-200">{order.customer_name}</td>
                <td className="p-4 font-semibold text-slate-100">Rp {Number(order.total_amount).toLocaleString('id-ID')}</td>
                <td className="p-4">
                  <span className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${
                    order.payment_status === 'paid' ? 'bg-amber-900/50 text-amber-400 border border-amber-700' : 
                    order.payment_status === 'unpaid' ? 'bg-yellow-900/50 text-yellow-400 border border-yellow-700' : 
                    'bg-red-900/50 text-red-400 border border-red-700'
                  }`}>
                    {order.payment_status}
                  </span>
                </td>
                <td className="p-4 text-sm text-slate-400">{new Date(order.created_at).toLocaleDateString('id-ID')}</td>
              </tr>
            )) : (
              <tr>
                <td colSpan="5" className="p-12 text-center text-slate-500">
                  <p className="text-xl">Tidak ada data transaksi</p>
                  <p className="text-sm mt-2">Filter tanggal atau tunggu transaksi masuk</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
