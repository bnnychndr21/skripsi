import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Coffee, Minus, Plus, Search, ShoppingBag, Sparkles, X } from 'lucide-react';
import Swal from 'sweetalert2';
import api, { assetUrl } from '../api/axios';
import { readCart, saveCart } from '../utils/cart';
import ScrollReveal from '../components/ScrollReveal';

const formatPrice = (price) => `Rp ${Number(price).toLocaleString('id-ID')}`;

export default function Menu() {
  const [searchParams] = useSearchParams();
  const tableNumber = searchParams.get('table');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState(() => {
    if (tableNumber && localStorage.getItem('table_number') !== tableNumber) {
      localStorage.removeItem('cart');
      localStorage.setItem('table_number', tableNumber);
      return [];
    }
    return readCart();
  });
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let isInitial = true;
    const loadMenu = () => {
      Promise.all([api.get('/products'), api.get('/categories')])
        .then(([productsResponse, categoriesResponse]) => {
          if (active) {
            setProducts(productsResponse.data);
            setCategories(categoriesResponse.data);
          }
        })
        .catch(() => {
          if (active && isInitial) {
            Swal.fire('Menu belum tersedia', 'Silakan coba muat ulang halaman beberapa saat lagi.', 'error');
          }
        })
        .finally(() => {
          isInitial = false;
          if (active) setLoading(false);
        });
    };

    loadMenu();
    const interval = setInterval(loadMenu, 10000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const addToCart = (product) => {
    const existing = cart.find((item) => item.id === product.id);
    const updated = existing
      ? cart.map((item) => item.id === product.id
        ? { ...item, quantity: Math.min(99, item.quantity + quantity) }
        : item)
      : [...cart, { ...product, quantity: Math.min(99, quantity) }];

    setCart(updated);
    saveCart(updated);
    setQuantity(1);
    setSelectedProduct(null);
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: `${quantity} ${product.name} ditambahkan`,
      showConfirmButton: false,
      timer: 1500,
    });
  };

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('id-ID');
    return products.filter((product) => {
      const inCategory = selectedCategory === 'all' || Number(product.category_id) === Number(selectedCategory);
      const matchesSearch = !query || [product.name, product.description, product.category?.name]
        .some((value) => value?.toLocaleLowerCase('id-ID').includes(query));
      return inCategory && matchesSearch;
    });
  }, [products, search, selectedCategory]);

  const cartCount = cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const cartTotal = cart.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0);

  return (
    <div className="min-h-screen bg-[#f7f4ec] pb-28 text-[#3d2718]">
      <header className="sticky top-0 z-30 border-b border-[#e6e5dc] bg-[#f7f4ec]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-8">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3d2718] text-[#f5bd68]"><Coffee size={21} /></span>
            <span><span className="block text-base font-black tracking-tight">DEJAVU</span><span className="block text-[9px] font-bold uppercase tracking-[0.25em] text-[#88807b]">coffee & kitchen</span></span>
          </Link>
          <div className="flex items-center gap-3">
            {tableNumber && <span className="rounded-full bg-[#eee9e5] px-3 py-2 text-xs font-bold text-[#684f3d]">Meja {tableNumber}</span>}
            <Link to="/cart" className="inline-flex items-center gap-2 rounded-full bg-[#3d2718] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#533824]">
              <ShoppingBag size={16} /><span className="hidden sm:inline">Keranjang</span><span className="rounded-full bg-white/15 px-2 py-0.5 text-xs">{cartCount}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-8">
        <ScrollReveal as="section" variant="scale" className="relative mt-6 overflow-hidden rounded-[2rem] bg-[#3d2718] px-6 py-9 text-white sm:mt-8 sm:px-10 sm:py-12 lg:px-14">
          <div className="absolute -right-16 -top-20 h-72 w-72 rounded-full bg-[#736053]/40 blur-3xl" />
          <div className="absolute bottom-0 right-[22%] h-28 w-28 rounded-full bg-[#bd7446]/25 blur-2xl" />
          <div className="relative max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#f5c984]">
              <Sparkles size={13} /> Menu pilihan Dejavu
            </span>
            <h1 className="mt-5 text-4xl font-black leading-tight tracking-[-0.04em] sm:text-5xl">Temukan teman<br className="hidden sm:block" /> untuk harimu.</h1>
            <p className="mt-4 max-w-md text-sm leading-6 text-white/70 sm:text-base">Diracik segar, disajikan dengan hangat. Pilih yang kamu suka dan kami siapkan segera.</p>
            {tableNumber && <p className="mt-6 inline-flex rounded-xl bg-[#f5bd68] px-4 py-2.5 text-sm font-bold text-[#3d2718]">Pesanan akan diantar ke Meja {tableNumber}</p>}
          </div>
          <Coffee className="absolute bottom-5 right-7 hidden h-36 w-36 -rotate-12 text-white/[0.08] sm:block lg:right-16 lg:h-48 lg:w-48" strokeWidth={1} />
        </ScrollReveal>

        <section className="mt-9">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#bd7446]">Dibuat sepenuh hati</p>
              <h2 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">Menu kami</h2>
            </div>
            <label className="flex w-full items-center gap-3 rounded-2xl border border-[#e4e3d9] bg-white px-4 py-3 text-[#89817c] shadow-sm sm:max-w-xs">
              <Search size={18} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari kopi atau makanan..." className="w-full bg-transparent text-sm text-[#3d2718] outline-none placeholder:text-[#aaa5a1]" />
            </label>
          </div>

          <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
            {[{ id: 'all', name: 'Semua menu' }, ...categories].map((category) => {
              const active = selectedCategory === String(category.id);
              return (
                <button key={category.id} onClick={() => setSelectedCategory(String(category.id))} className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-bold transition ${active ? 'bg-[#3d2718] text-white shadow-md shadow-[#3d2718]/15' : 'border border-[#e4e3d9] bg-white text-[#746c66] hover:border-[#aea49d]'}`}>
                  {category.name}
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => <div key={item} className="h-[340px] animate-pulse rounded-3xl bg-[#e9e9df]" />)}
            </div>
          ) : filteredProducts.length ? (
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product, index) => (
                <ScrollReveal key={`${selectedCategory}-${search}-${product.id}`} delay={(index % 6) * 60}>
                  <article className="group h-full overflow-hidden rounded-3xl border border-[#e7e5db] bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-[#3c2f26]/10">
                    <button onClick={() => { setSelectedProduct(product); setQuantity(1); }} className="relative block w-full overflow-hidden bg-[#ebe9df] text-left">
                      {product.image ? <img loading="lazy" decoding="async" src={assetUrl(product.image)} alt={product.name} className="h-52 w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="flex h-52 items-center justify-center text-[#9b918a]"><Coffee size={48} strokeWidth={1.2} /></div>}
                      <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#645449] backdrop-blur">{product.category?.name || 'Pilihan Dejavu'}</span>
                    </button>
                    <div className="p-5">
                      <button onClick={() => { setSelectedProduct(product); setQuantity(1); }} className="text-left text-lg font-extrabold text-[#3d2718] transition hover:text-[#bd7446]">{product.name}</button>
                      <p className="mt-2 min-h-10 text-sm leading-5 text-[#908a86]">{product.description || 'Disiapkan segar khusus untuk menemani harimu.'}</p>
                      <div className="mt-5 flex items-center justify-between">
                        <span className="font-black text-[#bd7446]">{formatPrice(product.price)}</span>
                        <button onClick={() => { setSelectedProduct(product); setQuantity(1); }} aria-label={`Pilih ${product.name}`} className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f1edea] text-[#5d4331] transition hover:bg-[#3d2718] hover:text-white"><Plus size={19} /></button>
                      </div>
                    </div>
                  </article>
                </ScrollReveal>
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-3xl border border-dashed border-[#ddd7d2] bg-white/60 px-6 py-16 text-center">
              <Coffee className="mx-auto text-[#b0a69f]" size={38} />
              <p className="mt-4 font-bold text-[#645a52]">{search ? 'Menu tidak ditemukan' : 'Menu belum tersedia'}</p>
              <p className="mt-1 text-sm text-[#96908b]">{search ? 'Coba kata kunci lain atau pilih kategori berbeda.' : 'Silakan kembali lagi sebentar lagi.'}</p>
            </div>
          )}
        </section>
      </main>

      {cartCount > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-30 mx-auto max-w-3xl">
          <Link to="/cart" className="flex items-center justify-between rounded-2xl bg-[#3d2718] px-5 py-4 text-white shadow-2xl shadow-[#3d2718]/30 transition hover:bg-[#533824]">
            <span className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10"><ShoppingBag size={19} /></span><span><span className="block text-sm font-bold">{cartCount} item di keranjang</span><span className="block text-xs text-white/65">Lihat pesananmu</span></span></span>
            <span className="flex items-center gap-2 font-bold">{formatPrice(cartTotal)} <ArrowRight size={17} /></span>
          </Link>
        </div>
      )}

      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#251910]/65 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={() => setSelectedProduct(null)}>
          <section role="dialog" aria-modal="true" aria-labelledby="product-title" className="relative w-full max-w-lg overflow-hidden rounded-t-[2rem] bg-[#fffefa] shadow-2xl sm:rounded-[2rem]" onClick={(event) => event.stopPropagation()}>
            <div className="relative">
              {selectedProduct.image ? <img src={assetUrl(selectedProduct.image)} alt={selectedProduct.name} className="h-52 w-full object-cover" /> : <div className="flex h-44 items-center justify-center bg-[#ebe9df] text-[#9b918a]"><Coffee size={48} /></div>}
              <button onClick={() => setSelectedProduct(null)} aria-label="Tutup detail menu" className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur"><X size={19} /></button>
            </div>
            <div className="p-6 sm:p-7">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bd7446]">{selectedProduct.category?.name || 'Pilihan Dejavu'}</p>
              <h2 id="product-title" className="mt-2 text-2xl font-black">{selectedProduct.name}</h2>
              <p className="mt-2 text-sm leading-6 text-[#837d78]">{selectedProduct.description || 'Disiapkan segar khusus untuk menemani harimu.'}</p>
              <div className="mt-6 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 rounded-full bg-[#f0f1eb] p-1.5">
                  <button onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label="Kurangi jumlah" className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#3d2718] shadow-sm"><Minus size={16} /></button>
                  <span className="w-6 text-center font-bold">{quantity}</span>
                  <button onClick={() => setQuantity(Math.min(99, quantity + 1))} aria-label="Tambah jumlah" className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#3d2718] shadow-sm"><Plus size={16} /></button>
                </div>
                <span className="text-lg font-black text-[#bd7446]">{formatPrice(selectedProduct.price * quantity)}</span>
              </div>
              <button onClick={() => addToCart(selectedProduct)} className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#3d2718] py-4 font-bold text-white transition hover:bg-[#533824]">
                <ShoppingBag size={17} /> Tambahkan ke keranjang
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
