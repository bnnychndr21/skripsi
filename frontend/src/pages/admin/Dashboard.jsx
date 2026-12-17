import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  ClipboardList,
  Clock3,
  Coffee,
  CreditCard,
  PackageCheck,
  Sparkles,
} from 'lucide-react';
import api from '../../api/axios';

const currency = (amount) => `Rp ${Number(amount || 0).toLocaleString('id-ID')}`;

const statusLabels = {
  pending: 'Menunggu',
  processing: 'Diproses',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const response = await api.get('/admin/dashboard');
      setStats(response.data);
    } catch (error) {
      console.error(error);
      setStats(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="admin-overview admin-overview--loading" aria-label="Memuat ringkasan">
        <div className="overview-skeleton overview-skeleton--hero" />
        <div className="overview-stat-grid">
          {[1, 2, 3, 4].map((item) => <div key={item} className="overview-skeleton overview-skeleton--stat" />)}
        </div>
        <div className="overview-skeleton overview-skeleton--panel" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="dashboard-empty-state">
        <span className="dashboard-empty-icon"><BarChart3 size={24} /></span>
        <p className="dashboard-section-kicker">Ringkasan operasional</p>
        <h2>Data belum dapat dimuat</h2>
        <p>Periksa koneksi server dan database, lalu coba lagi.</p>
        <button type="button" className="dashboard-primary-button" onClick={() => { setLoading(true); fetchStats(); }}>
          Coba lagi <ArrowRight size={16} />
        </button>
      </div>
    );
  }

  const sales = [...(stats.sales_chart || [])].sort((a, b) => new Date(a.date) - new Date(b.date));
  const maxSales = Math.max(...sales.map((sale) => Number(sale.total) || 0), 1);
  const metrics = [
    { label: 'Total pesanan', value: Number(stats.total_orders || 0).toLocaleString('id-ID'), note: 'Seluruh pesanan masuk', Icon: ClipboardList, tone: 'forest' },
    { label: 'Pendapatan', value: currency(stats.total_revenue), note: 'Dari pembayaran lunas', Icon: CreditCard, tone: 'gold' },
    { label: 'Pembayaran menunggu', value: Number(stats.pending_payments || 0).toLocaleString('id-ID'), note: 'Perlu ditindaklanjuti', Icon: Clock3, tone: 'peach' },
    { label: 'Menu tersedia', value: Number(stats.total_menu || 0).toLocaleString('id-ID'), note: 'Produk di katalog', Icon: Coffee, tone: 'sage' },
  ];

  return (
    <div className="admin-overview">
      <section className="dashboard-welcome">
        <div className="dashboard-welcome-copy">
          <span className="dashboard-welcome-eyebrow"><Sparkles size={14} /> RUANG KERJA DEJAVU</span>
          <h2>Selamat datang kembali.</h2>
          <p>Semua yang penting untuk operasional cafe, dalam satu ringkasan.</p>
          <div className="dashboard-welcome-actions">
            <Link to="/admin/orders" className="dashboard-welcome-button">Lihat pesanan <ArrowRight size={16} /></Link>
            <Link to="/admin/menu" className="dashboard-welcome-link">Kelola menu <ArrowUpRight size={15} /></Link>
          </div>
        </div>
        <div className="dashboard-welcome-note">
          <span className="dashboard-welcome-note-icon"><Coffee size={20} /></span>
          <span><strong>Racik hari yang baik</strong><small>Terima kasih sudah menjaga pengalaman Dejavu.</small></span>
        </div>
        <span className="dashboard-welcome-orb dashboard-welcome-orb--one" />
        <span className="dashboard-welcome-orb dashboard-welcome-orb--two" />
      </section>

      <section className="overview-stat-grid" aria-label="Statistik utama">
        {metrics.map(({ label, value, note, Icon, tone }) => (
          <article className="overview-stat-card" key={label}>
            <div className={`overview-stat-icon overview-stat-icon--${tone}`}><Icon size={19} strokeWidth={1.9} /></div>
            <p>{label}</p>
            <strong>{value}</strong>
            <span>{note}</span>
          </article>
        ))}
      </section>

      <section className="overview-panel-grid">
        <article className="overview-panel overview-panel--sales">
          <div className="overview-panel-heading">
            <div>
              <p className="dashboard-section-kicker">PERFORMA</p>
              <h3>Penjualan harian</h3>
            </div>
            <span className="overview-panel-icon"><BarChart3 size={18} /></span>
          </div>
          {sales.length ? (
            <div className="sales-chart-list">
              {sales.map((sale) => {
                const date = new Date(sale.date);
                return (
                  <div className="sales-chart-row" key={sale.date}>
                    <span className="sales-chart-date">{date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}</span>
                    <div className="sales-chart-track">
                      <span className="sales-chart-bar" style={{ width: `${Math.max((Number(sale.total) / maxSales) * 100, 4)}%` }} />
                    </div>
                    <strong>{currency(sale.total)}</strong>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="dashboard-inline-empty"><BarChart3 size={20} /><span>Belum ada transaksi lunas untuk ditampilkan.</span></div>
          )}
        </article>

        <article className="overview-panel">
          <div className="overview-panel-heading">
            <div>
              <p className="dashboard-section-kicker">FAVORIT PELANGGAN</p>
              <h3>Menu terlaris</h3>
            </div>
            <span className="overview-panel-icon overview-panel-icon--gold"><PackageCheck size={18} /></span>
          </div>
          {stats.top_menus?.length ? (
            <ol className="top-menu-list">
              {stats.top_menus.map((menu, index) => (
                <li key={`${menu.name}-${index}`}>
                  <span className="top-menu-rank">{String(index + 1).padStart(2, '0')}</span>
                  <span className="top-menu-name">{menu.name}</span>
                  <strong>{Number(menu.quantity).toLocaleString('id-ID')}<small> terjual</small></strong>
                </li>
              ))}
            </ol>
          ) : (
            <div className="dashboard-inline-empty"><Coffee size={20} /><span>Menu terlaris akan muncul setelah transaksi lunas.</span></div>
          )}
        </article>
      </section>

      <section className="overview-panel overview-panel--orders">
        <div className="overview-panel-heading">
          <div>
            <p className="dashboard-section-kicker">AKTIVITAS TERBARU</p>
            <h3>Pesanan terakhir</h3>
          </div>
          <Link to="/admin/orders" className="overview-panel-action">Semua pesanan <ArrowRight size={15} /></Link>
        </div>
        {stats.recent_orders?.length ? (
          <div className="recent-order-list">
            {stats.recent_orders.map((order) => (
              <div className="recent-order-row" key={order.id}>
                <span className="recent-order-icon"><ClipboardList size={17} /></span>
                <span className="recent-order-main">
                  <strong>{order.order_number}</strong>
                  <small>{order.customer_name} · {new Date(order.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</small>
                </span>
                <span className={`dashboard-status dashboard-status--${order.status || 'pending'}`}>{statusLabels[order.status] || order.status}</span>
                <strong className="recent-order-total">{currency(order.total_amount)}</strong>
              </div>
            ))}
          </div>
        ) : (
          <div className="dashboard-inline-empty"><ClipboardList size={20} /><span>Belum ada pesanan yang masuk.</span></div>
        )}
      </section>
    </div>
  );
}
