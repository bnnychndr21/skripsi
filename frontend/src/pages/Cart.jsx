import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Coffee, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import Swal from 'sweetalert2';
import api from '../api/axios';
import { readCart, reconcileCartWithProducts, saveCart } from '../utils/cart';

const formatPrice = (price) => `Rp ${Number(price).toLocaleString('id-ID')}`;

export default function Cart() {
  const [cart, setCart] = useState(readCart);
  const navigate = useNavigate();
  const tableNumber = localStorage.getItem('table_number');

  useEffect(() => {
    let active = true;
    api.get('/products')
      .then((response) => {
        if (!active || !Array.isArray(response.data)) return;
        const { cart: synced, changed, removedCount } = reconcileCartWithProducts(readCart(), response.data);
        if (changed) {
          saveCart(synced);
          setCart(synced);
        }
        if (removedCount > 0) {
          Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'info',
            title: 'Keranjang diperbarui karena ada menu yang sudah tidak tersedia.',
            showConfirmButton: false,
            timer: 3000,
          });
        }
      })
      .catch(() => {
        // Ignore silent sync error when loading cart
      });

    return () => {
      active = false;
    };
  }, []);

  const updateQty = (id, delta) => {
    const updated = cart.map((item) => item.id === id
      ? { ...item, quantity: Math.min(99, item.quantity + delta) }
      : item).filter((item) => item.quantity > 0);
    setCart(updated);
    saveCart(updated);
  };

  const removeItem = (id) => {
    const updated = cart.filter((item) => item.id !== id);
    setCart(updated);
    saveCart(updated);
  };

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + (Number(item.price) * item.quantity), 0);

  return (
    <div className="min-h-screen bg-[#f7f4ec] px-4 py-8 text-[#3d2718] sm:px-8 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <Link to="/menu" className="inline-flex items-center gap-2 text-sm font-bold text-[#827973] transition hover:text-[#3d2718]"><ArrowLeft size={17} /> Kembali ke menu</Link>
        <div className="mt-7 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#bd7446]">Hampir siap</p><h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">Keranjangmu</h1></div>
          {tableNumber && <span className="rounded-full bg-[#eee9e5] px-4 py-2 text-sm font-bold text-[#684f3d]">Pesanan Meja {tableNumber}</span>}
        </div>

        {!cart.length ? (
          <section className="mt-8 rounded-[2rem] border border-[#e7e5db] bg-white px-6 py-16 text-center shadow-sm">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f1edea] text-[#766559]"><ShoppingBag size={28} /></span>
            <h2 className="mt-5 text-xl font-black">Keranjang masih kosong</h2>
            <p className="mt-2 text-sm text-[#908984]">Yuk, pilih minuman atau makanan favoritmu.</p>
            <Link to="/menu" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#3d2718] px-6 py-3 font-bold text-white transition hover:bg-[#533824]">Jelajahi menu <ArrowRight size={17} /></Link>
          </section>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
            <section className="overflow-hidden rounded-[2rem] border border-[#e7e5db] bg-white shadow-sm">
              <div className="border-b border-[#efeee8] px-6 py-5"><h2 className="font-extrabold">Pilihanmu <span className="ml-1 text-sm font-medium text-[#918b87]">({itemCount} item)</span></h2></div>
              <div className="divide-y divide-[#efeee8]">
                {cart.map((item) => (
                  <article key={item.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:px-6">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#f1eee5] text-[#9b918a]"><Coffee size={24} /></span>
                    <div className="min-w-0 flex-1"><h3 className="truncate font-bold">{item.name}</h3><p className="mt-1 text-sm text-[#908984]">{formatPrice(item.price)} / item</p></div>
                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="flex items-center gap-2 rounded-full bg-[#f2f3ed] p-1">
                        <button onClick={() => updateQty(item.id, -1)} aria-label={`Kurangi ${item.name}`} className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#3d2718] shadow-sm"><Minus size={15} /></button>
                        <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                        <button onClick={() => updateQty(item.id, 1)} aria-label={`Tambah ${item.name}`} disabled={item.quantity >= 99} className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#3d2718] shadow-sm disabled:opacity-40"><Plus size={15} /></button>
                      </div>
                      <span className="w-28 text-right font-extrabold">{formatPrice(item.price * item.quantity)}</span>
                      <button onClick={() => removeItem(item.id)} aria-label={`Hapus ${item.name}`} className="flex h-9 w-9 items-center justify-center rounded-full text-[#a67462] transition hover:bg-[#f8ece7]"><Trash2 size={17} /></button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <aside className="h-fit rounded-[2rem] border border-[#e7e5db] bg-white p-6 shadow-sm lg:sticky lg:top-8">
              <h2 className="text-lg font-extrabold">Ringkasan</h2>
              <div className="mt-5 flex justify-between text-sm text-[#908984]"><span>Total item</span><span>{itemCount}</span></div>
              <div className="mt-4 flex justify-between border-t border-[#efeee8] pt-4"><span className="font-bold">Total</span><span className="text-xl font-black text-[#bd7446]">{formatPrice(total)}</span></div>
              <button onClick={() => navigate('/checkout')} className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#3d2718] py-4 font-bold text-white transition hover:bg-[#533824]">Lanjut checkout <ArrowRight size={17} /></button>
              <p className="mt-4 text-center text-xs leading-5 text-[#9b9590]">Pesananmu disiapkan setelah checkout berhasil.</p>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
