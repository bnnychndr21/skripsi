import React, { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './store/authStore';

// Pages
import Login from './pages/Login';
import Home from './pages/Home';
import Menu from './pages/Menu';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import OrderStatus from './pages/OrderStatus';
import DashboardLayout from './layouts/DashboardLayout';

const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminMenu = lazy(() => import('./pages/admin/Menu'));
const AdminCategories = lazy(() => import('./pages/admin/Categories'));
const AdminOrders = lazy(() => import('./pages/admin/Orders'));
const AdminReports = lazy(() => import('./pages/admin/Reports'));
const AdminQrCodes = lazy(() => import('./pages/admin/QrCodes'));
const AdminPaymentMethods = lazy(() => import('./pages/admin/PaymentMethods'));
const KasirDashboard = lazy(() => import('./pages/kasir/Dashboard'));

const App = () => {
  const { checkAuth, user } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <Router>
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#f7f4ec] text-[#827973]">Memuat halaman...</div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/menu" element={<Menu />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order-status/:orderNumber" element={<OrderStatus />} />
          
          <Route path="/admin" element={user?.role === 'admin' ? <DashboardLayout role="admin"><AdminDashboard /></DashboardLayout> : <Navigate to="/login" />} />
          <Route path="/admin/menu" element={user?.role === 'admin' ? <DashboardLayout role="admin"><AdminMenu /></DashboardLayout> : <Navigate to="/login" />} />
          <Route path="/admin/categories" element={user?.role === 'admin' ? <DashboardLayout role="admin"><AdminCategories /></DashboardLayout> : <Navigate to="/login" />} />
          <Route path="/admin/orders" element={user?.role === 'admin' ? <DashboardLayout role="admin"><AdminOrders /></DashboardLayout> : <Navigate to="/login" />} />
          <Route path="/admin/reports" element={user?.role === 'admin' ? <DashboardLayout role="admin"><AdminReports /></DashboardLayout> : <Navigate to="/login" />} />
          <Route path="/admin/payment-methods" element={user?.role === 'admin' ? <DashboardLayout role="admin"><AdminPaymentMethods /></DashboardLayout> : <Navigate to="/login" />} />
          <Route path="/admin/qr-codes" element={user?.role === 'admin' ? <DashboardLayout role="admin"><AdminQrCodes /></DashboardLayout> : <Navigate to="/login" />} />
          <Route path="/kasir" element={user?.role === 'kasir' ? <KasirDashboard /> : <Navigate to="/login" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Router>
  );
};

export default App;
