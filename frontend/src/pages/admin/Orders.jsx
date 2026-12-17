import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import { Link } from 'react-router-dom';
import Swal from 'sweetalert2';

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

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
      setError(true);
      setLoading(false);
    }
  };

  const updateStatus = async (id, field, value) => {
    try {
      const endpoint = field === 'status' ? `/admin/orders/${id}/status` : `/admin/orders/${id}/payment-status`;
      await api.patch(endpoint, { [field]: value });
      Swal.fire('Sukses', 'Status berhasil diperbarui', 'success');
      fetchOrders();
    } catch (error) {
      Swal.fire('Gagal', 'Terjadi kesalahan', 'error');
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-slate-950 p-8 animate-pulse">
      <div className="h-9 w-60 bg-slate-800 rounded mb-8" />
      <div className="bg-slate-900 border border-slate-800 rounded h-96" />
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 p-4 md:p-8 text-slate-100">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-8">
          <div>
            <p className="text-primary-400 font-semibold uppercase tracking-wider text-sm">Cafe Dejavu</p>
            <h1 className="text-3xl font-bold text-white mt-1">Kelola Pesanan</h1>
            <p className="text-slate-400 mt-1">Pantau pesanan pelanggan secara otomatis.</p>
          </div>
          <Link to="/admin" className="bg-slate-700 hover:bg-slate-600 text-white px-5 py-3 rounded-xl font-semibold text-center">Kembali</Link>
        </div>

        {error && <div className="bg-red-500/10 border border-red-500/30 text-red-300 rounded-xl p-4 mb-6">Data pesanan gagal dimuat. Pastikan sudah login sebagai admin.</div>}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-800/80 text-slate-300 text-sm uppercase tracking-wide">
                <th className="p-4">No. Pesanan</th>
                <th className="p-4">Pemesan</th>
                <th className="p-4">Meja</th>
                <th className="p-4">Total</th>
                <th className="p-4">Aksi</th>
                <th className="p-4">Tanggal</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(order => (
                <tr key={order.id} className="border-t border-slate-800 hover:bg-slate-800/50 transition">
                  <td className="p-4">
                    <div className="font-bold text-primary-400">{order.order_number}</div>
                    {order.payment?.payment_method?.name && (
                      <span className="mt-1 inline-block rounded bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-300">
                        {order.payment.payment_method.name}
                      </span>
                    )}
                  </td>
                  <td className="p-4 font-medium text-slate-200">{order.customer_name}</td>
                  <td className="p-4 text-slate-300">{order.table_number ? `Meja ${order.table_number}` : '-'}</td>
                  <td className="p-4 font-bold text-slate-100">Rp {Number(order.total_amount).toLocaleString('id-ID')}</td>
                  <td className="p-4 space-x-2">
                    <div className="flex flex-col gap-2">
                      <select 
                        value={order.status} 
                        onChange={(e) => updateStatus(order.id, 'status', e.target.value)}
                        className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200"
                      >
                        <option value="pending">Pending</option>
                        <option value="processing">Processing</option>
                        <option value="completed">Done</option>
                        <option value="cancelled">Cancel</option>
                      </select>
                      <button 
                        onClick={() => updateStatus(order.id, 'payment_status', 'paid')}
                        disabled={order.payment_status === 'paid'}
                        className={`px-2 py-1 rounded-lg text-xs font-bold ${order.payment_status === 'paid' ? 'bg-amber-900 text-amber-400 cursor-not-allowed' : 'bg-amber-600 hover:bg-amber-500 text-white'}`}
                      >
                        {order.payment_status === 'paid' ? 'LUNAS' : 'BAYAR'}
                      </button>
                    </div>
                  </td>
                  <td className="p-4 text-sm text-slate-400">{new Date(order.created_at).toLocaleDateString('id-ID')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
