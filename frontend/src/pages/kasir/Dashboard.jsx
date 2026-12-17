import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock3,
  ClipboardList,
  Printer,
  RefreshCw,
  Search,
  ShoppingBag,
  SlidersHorizontal,
} from 'lucide-react';
import api from '../../api/axios';
import Swal from 'sweetalert2';
import DashboardLayout from '../../layouts/DashboardLayout';

const currency = (amount) => `Rp ${Number(amount || 0).toLocaleString('id-ID')}`;

const statusLabels = {
  pending: 'Menunggu',
  processing: 'Diproses',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

export default function KasirDashboard() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const knownPaidIdsRef = useRef(null);

  const fetchOrders = async () => {
    try {
      const response = await api.get('/cashier/orders');
      const nextOrders = response.data;
      const nextPaidIds = new Set(
        nextOrders.filter((item) => item.payment_status === 'paid').map((item) => item.id),
      );

      if (knownPaidIdsRef.current !== null) {
        const newlyPaid = nextOrders.find(
          (item) => item.payment_status === 'paid' && !knownPaidIdsRef.current.has(item.id),
        );
        if (newlyPaid) {
          Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: `Pembayaran lunas: ${newlyPaid.order_number} (${newlyPaid.customer_name})`,
            showConfirmButton: false,
            timer: 3000,
          });
        }
      }

      knownPaidIdsRef.current = nextPaidIds;
      setOrders(nextOrders);
    } catch {
      Swal.fire('Gagal', 'Data pesanan tidak dapat dimuat', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 5000);
    return () => clearInterval(interval);
  }, []);

  const updatePaymentStatus = async (id, payment_status) => {
    try {
      await api.patch(`/cashier/orders/${id}/payment-status`, { payment_status });
      Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Pembayaran dikonfirmasi', showConfirmButton: false, timer: 1500 });
      fetchOrders();
    } catch {
      Swal.fire('Gagal', 'Gagal update status pembayaran', 'error');
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/cashier/orders/${id}/status`, { status });
      Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Status diperbarui', showConfirmButton: false, timer: 1500 });
      fetchOrders();
    } catch {
      Swal.fire('Gagal', 'Status pesanan tidak dapat diperbarui', 'error');
    }
  };

  const printStruk = (order) => {
    const printWindow = window.open('', '_blank', 'width=400,height=600');
    printWindow.document.write(`<html><head><title>Struk #${order.order_number}</title><style>body{font-family:monospace;padding:20px;font-size:14px}.center{text-align:center}.line{border-bottom:1px dashed #000;margin:10px 0}</style></head><body><div class="center"><h3>CAFE DEJAVU</h3><p>Jambi</p></div><div class="line"></div><p>No: ${order.order_number}</p><p>Nama: ${order.customer_name}</p><div class="line"></div>${order.order_items.map(item => `<div style="display:flex;justify-content:space-between"><span>${item.product_name} x${item.quantity}</span><span>${currency(item.subtotal)}</span></div>`).join('')}<div class="line"></div><strong>TOTAL: ${currency(order.total_amount)}</strong><div class="line"></div><div class="center">Terima Kasih!</div></body></html>`);
    printWindow.document.close();
    printWindow.print();
  };

  const query = search.trim().toLowerCase();
  const filteredOrders = orders.filter((order) => {
    const matchesSearch = order.order_number.toLowerCase().includes(query)
      || order.customer_name.toLowerCase().includes(query);
    return matchesSearch && (filter === 'all' || order.status === filter);
  });

  const pending = orders.filter((order) => order.status === 'pending').length;
  const processing = orders.filter((order) => order.status === 'processing').length;
  const completed = orders.filter((order) => order.status === 'completed').length;

  return (
    <DashboardLayout role="kasir">
      <div className="cashier-dashboard">
        <section className="cashier-welcome">
          <div>
            <p className="cashier-welcome-eyebrow"><ShoppingBag size={14} /> MEJA KASIR</p>
            <h2>Pesanan, siap dilayani.</h2>
            <p>Kelola antrean dan pembayaran pelanggan dengan mudah.</p>
          </div>
          <div className="cashier-live-note">
            <span className="cashier-live-dot" />
            <span><strong>Sinkron otomatis</strong><small>Pesanan diperbarui setiap 5 detik</small></span>
            <button type="button" onClick={fetchOrders} aria-label="Muat ulang pesanan"><RefreshCw size={17} /></button>
          </div>
        </section>

        <section className="cashier-stat-grid" aria-label="Ringkasan antrean">
          <article className="cashier-stat-card cashier-stat-card--pending">
            <span className="cashier-stat-icon"><Clock3 size={19} /></span>
            <span className="cashier-stat-label">Menunggu</span>
            <strong>{pending}</strong>
            <small>Perlu segera diproses</small>
          </article>
          <article className="cashier-stat-card cashier-stat-card--processing">
            <span className="cashier-stat-icon"><RefreshCw size={19} /></span>
            <span className="cashier-stat-label">Sedang dibuat</span>
            <strong>{processing}</strong>
            <small>Dalam proses penyajian</small>
          </article>
          <article className="cashier-stat-card cashier-stat-card--completed">
            <span className="cashier-stat-icon"><Check size={19} /></span>
            <span className="cashier-stat-label">Selesai</span>
            <strong>{completed}</strong>
            <small>Pesanan sudah dituntaskan</small>
          </article>
        </section>

        <section className="cashier-orders-panel">
          <div className="cashier-orders-heading">
            <div>
              <p className="dashboard-section-kicker">OPERASIONAL HARI INI</p>
              <h3>Antrean pesanan <span>{orders.length}</span></h3>
              <p>Pantau status pesanan dan pembayaran dalam satu tempat.</p>
            </div>
            <div className="cashier-refresh-label"><span className="cashier-live-dot" /> Live</div>
          </div>

          <div className="cashier-toolbar">
            <label className="cashier-search">
              <Search size={18} />
              <input
                type="search"
                placeholder="Cari nomor pesanan atau pelanggan..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <label className="cashier-filter">
              <SlidersHorizontal size={17} />
              <select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter status pesanan">
                <option value="all">Semua status</option>
                <option value="pending">Menunggu</option>
                <option value="processing">Diproses</option>
                <option value="completed">Selesai</option>
                <option value="cancelled">Dibatalkan</option>
              </select>
            </label>
          </div>

          <div className="cashier-table-wrap">
            <table className="cashier-orders-table">
              <thead>
                <tr>
                  <th>Pesanan</th>
                  <th>Pelanggan</th>
                  <th>Total</th>
                  <th>Pembayaran</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td className="cashier-table-empty" colSpan="6">Memuat antrean pesanan...</td></tr>
                ) : filteredOrders.length ? filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong className="cashier-order-number">{order.order_number}</strong>
                      <small className="cashier-order-time">{new Date(order.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</small>
                    </td>
                    <td>
                      <span className="cashier-customer-name">{order.customer_name}</span>
                      {order.table_number && (
                        <small className="cashier-order-time">Meja {order.table_number}</small>
                      )}
                      {order.payment?.payment_method?.name && (
                        <small className="cashier-order-time">{order.payment.payment_method.name}</small>
                      )}
                    </td>
                    <td><strong className="cashier-order-total">{currency(order.total_amount)}</strong></td>
                    <td>
                      {order.payment_status === 'unpaid' ? (
                        <button type="button" onClick={() => updatePaymentStatus(order.id, 'paid')} className="cashier-pay-button">
                          Konfirmasi
                        </button>
                      ) : (
                        <span className={`cashier-payment-status cashier-payment-status--${order.payment_status}`}>
                          <Check size={13} /> {order.payment_status === 'paid' ? 'Lunas' : order.payment_status}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`dashboard-status dashboard-status--${order.status || 'pending'}`}>
                        <span /> {statusLabels[order.status] || order.status}
                      </span>
                    </td>
                    <td>
                      <div className="cashier-order-actions">
                        <select value={order.status} onChange={(event) => updateStatus(order.id, event.target.value)} aria-label={`Ubah status ${order.order_number}`}>
                          <option value="pending">Menunggu</option>
                          <option value="processing">Diproses</option>
                          <option value="completed">Selesai</option>
                          <option value="cancelled">Dibatalkan</option>
                        </select>
                        <button type="button" onClick={() => printStruk(order)} className="cashier-print-button" aria-label={`Cetak struk ${order.order_number}`} title="Cetak struk">
                          <Printer size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td className="cashier-table-empty" colSpan="6">
                      <span className="cashier-empty-icon"><ClipboardList size={23} /></span>
                      <strong>{orders.length ? 'Tidak ada pesanan yang cocok' : 'Belum ada pesanan masuk'}</strong>
                      <small>{orders.length ? 'Ubah kata kunci atau filter status.' : 'Pesanan baru akan tampil otomatis di sini.'}</small>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="cashier-table-footer">
            <span>Menampilkan <strong>{filteredOrders.length}</strong> dari <strong>{orders.length}</strong> pesanan</span>
            <span><span className="cashier-live-dot" /> Data diperbarui otomatis</span>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
