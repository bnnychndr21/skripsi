import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Coffee, LockKeyhole, Mail } from 'lucide-react';
import useAuthStore from '../store/authStore';
import Swal from 'sweetalert2';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login, loading } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    const result = await login({ email, password });
    if (result.success) {
      Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Login berhasil', showConfirmButton: false, timer: 1500 });
      const user = useAuthStore.getState().user;
      if (user?.role === 'admin') navigate('/admin');
      else if (user?.role === 'kasir') navigate('/kasir');
      else navigate('/');
    } else {
      Swal.fire('Tidak dapat masuk', result.message, 'error');
    }
  };

  return (
    <main className="flex min-h-screen bg-[#f7f4ec] text-[#3d2718]">
      <section className="relative hidden min-h-screen flex-1 overflow-hidden bg-[#3d2718] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-32 -top-32 h-[34rem] w-[34rem] rounded-full border border-white/10" />
        <div className="absolute -right-16 -top-16 h-[24rem] w-[24rem] rounded-full border border-white/10" />
        <Link to="/" className="relative z-10 inline-flex w-fit items-center gap-3 text-white no-underline">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-[#f5bd68]"><Coffee size={22} /></span>
          <span><strong className="block tracking-widest">DEJAVU</strong><small className="text-[9px] uppercase tracking-[0.25em] text-white/55">coffee & kitchen</small></span>
        </Link>
        <div className="relative z-10 max-w-xl">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#f5bd68]">Ruang kerja Dejavu</p>
          <h1 className="mt-5 text-5xl font-black leading-[1.08] tracking-[-0.04em]">Sajikan pengalaman yang selalu ingin diulang.</h1>
          <p className="mt-5 max-w-md leading-7 text-white/65">Kelola menu, pantau pesanan, dan bantu setiap pelanggan menikmati waktunya di Cafe Dejavu.</p>
        </div>
        <p className="relative z-10 text-xs text-white/45">© Cafe Dejavu · Internal workspace</p>
      </section>

      <section className="flex min-h-screen w-full items-center justify-center px-5 py-10 lg:w-[48%] lg:flex-none">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-9 inline-flex items-center gap-2 text-sm font-bold text-[#817974] transition hover:text-[#3d2718]"><ArrowLeft size={16} /> Kembali ke beranda</Link>
          <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eee9e5] text-[#5d4331] lg:hidden"><Coffee size={23} /></span>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#bd7446]">Selamat datang kembali</p>
          <h2 className="mt-2 text-3xl font-black tracking-tight">Masuk ke panel</h2>
          <p className="mt-2 text-sm leading-6 text-[#908984]">Gunakan akun staf untuk mengelola operasional Cafe Dejavu.</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <label className="block">
              <span className="mb-2 block text-sm font-bold text-[#645a52]">Email</span>
              <span className="flex items-center gap-3 rounded-xl border border-[#e5e0dc] bg-white px-4 transition focus-within:border-[#928379] focus-within:ring-4 focus-within:ring-[#eee9e5]">
                <Mail size={17} className="shrink-0 text-[#a39d98]" />
                <input type="email" autoComplete="username" placeholder="nama@cafedejavu.com" className="w-full bg-transparent py-3.5 text-[#3d2718] outline-none placeholder:text-[#aaa5a1]" value={email} onChange={(event) => setEmail(event.target.value)} required />
              </span>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-bold text-[#645a52]">Kata sandi</span>
              <span className="flex items-center gap-3 rounded-xl border border-[#e5e0dc] bg-white px-4 transition focus-within:border-[#928379] focus-within:ring-4 focus-within:ring-[#eee9e5]">
                <LockKeyhole size={17} className="shrink-0 text-[#a39d98]" />
                <input type="password" autoComplete="current-password" placeholder="Masukkan kata sandi" className="w-full bg-transparent py-3.5 text-[#3d2718] outline-none placeholder:text-[#aaa5a1]" value={password} onChange={(event) => setPassword(event.target.value)} required />
              </span>
            </label>
            <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#3d2718] py-4 font-bold text-white shadow-lg shadow-[#3d2718]/15 transition hover:bg-[#533824] disabled:cursor-wait disabled:opacity-60">
              {loading ? 'Memeriksa akun...' : <>Masuk ke panel <ArrowRight size={17} /></>}
            </button>
          </form>

          <p className="mt-6 text-center text-xs leading-5 text-[#a39d98]">Halaman ini hanya untuk admin dan staf kasir.</p>
        </div>
      </section>
    </main>
  );
}
