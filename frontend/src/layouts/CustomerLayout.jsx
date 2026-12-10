import React from 'react';
import { Link, useLocation } from 'react-router-dom';

export default function CustomerLayout({ children }) {
  const location = useLocation();
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <nav className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link to="/" className="text-2xl font-bold text-primary-400">Cafe Dejavu</Link>
          <div className="space-x-6">
            <Link to="/menu" className={`hover:text-primary-400 ${location.pathname === '/menu' ? 'text-primary-400 font-bold' : 'text-slate-300'}`}>Menu</Link>
            <Link to="/cart" className="bg-primary-600 text-white px-5 py-2 rounded-full hover:bg-primary-500 transition shadow-lg">Keranjang</Link>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
