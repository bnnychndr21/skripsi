import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Coffee,
  CreditCard,
  LayoutDashboard,
  LogOut,
  QrCode,
  ShoppingBasket,
  Tags,
  ClipboardList,
  ArrowUpRight,
} from 'lucide-react';
import useAuthStore from '../store/authStore';

const adminNavs = [
  { name: 'Ringkasan', path: '/admin', icon: LayoutDashboard },
  { name: 'Produk & Menu', path: '/admin/menu', icon: Coffee },
  { name: 'Pesanan', path: '/admin/orders', icon: ClipboardList },
  { name: 'Kategori', path: '/admin/categories', icon: Tags },
  { name: 'Pembayaran', path: '/admin/payment-methods', icon: CreditCard },
  { name: 'Laporan', path: '/admin/reports', icon: BarChart3 },
  { name: 'QR Meja', path: '/admin/qr-codes', icon: QrCode },
];

const cashierNavs = [
  { name: 'Pesanan & Kasir', path: '/kasir', icon: ShoppingBasket },
];

export default function DashboardLayout({ children, role }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const navs = role === 'admin' ? adminNavs : cashierNavs;
  const activePage = navs.find((item) => item.path === location.pathname);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <Link to="/" className="dashboard-brand">
          <span className="dashboard-brand-icon"><Coffee size={21} /></span>
          <span><strong>DEJAVU</strong><small>COFFEE & KITCHEN</small></span>
        </Link>

        <div className="dashboard-nav-label">{role === 'admin' ? 'WORKSPACE ADMIN' : 'WORKSPACE KASIR'}</div>
        <nav className="dashboard-nav" aria-label="Navigasi panel">
          {navs.map(({ name, path, icon: Icon }) => {
            const active = location.pathname === path;
            return (
              <Link key={path} to={path} className={`dashboard-nav-link${active ? ' is-active' : ''}`}>
                <Icon size={18} strokeWidth={1.9} />
                <span>{name}</span>
                {active && <span className="dashboard-nav-indicator" />}
              </Link>
            );
          })}
        </nav>

        {role === 'admin' && (
          <Link to="/admin/qr-codes" className="dashboard-qr-card">
            <span className="dashboard-qr-icon"><QrCode size={18} /></span>
            <span><strong>QR untuk meja</strong><small>Cetak kode pemesanan</small></span>
            <ArrowUpRight size={16} />
          </Link>
        )}

        <div className="dashboard-sidebar-bottom">
          <span className="dashboard-avatar">{(user?.name || (role === 'admin' ? 'A' : 'K')).charAt(0).toUpperCase()}</span>
          <span className="dashboard-user-copy"><strong>{user?.name || (role === 'admin' ? 'Administrator' : 'Kasir')}</strong><small>{role === 'admin' ? 'Admin Dejavu' : 'Kasir Dejavu'}</small></span>
          <button type="button" className="dashboard-logout-icon" onClick={handleLogout} aria-label="Keluar">
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="dashboard-topbar-title">
            <span className="dashboard-mobile-logo"><Coffee size={17} /></span>
            <span className="dashboard-eyebrow">CAFE DEJAVU <span>/</span> {role === 'admin' ? 'ADMIN' : 'KASIR'}</span>
            <h1>{activePage?.name || (role === 'admin' ? 'Panel Admin' : 'Panel Kasir')}</h1>
          </div>
          <div className="dashboard-topbar-actions">
            <span className="dashboard-live"><span /> Sistem aktif</span>
            <Link to="/" className="dashboard-store-link">Lihat website <ArrowUpRight size={15} /></Link>
            <button type="button" className="dashboard-mobile-logout" onClick={handleLogout} aria-label="Keluar"><LogOut size={17} /></button>
          </div>
        </header>

        <div className="dashboard-mobile-nav">
          {navs.map(({ name, path, icon: Icon }) => (
            <Link key={path} to={path} aria-label={name} title={name} className={location.pathname === path ? 'is-active' : ''}><Icon size={18} /><span>{name}</span></Link>
          ))}
        </div>

        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  );
}
