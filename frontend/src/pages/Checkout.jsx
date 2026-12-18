import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Coffee, CreditCard, MapPin, ShieldCheck } from 'lucide-react';
import api, { assetUrl } from '../api/axios';
import Swal from 'sweetalert2';
import { readCart, reconcileCartWithProducts, saveCart } from '../utils/cart';
import { ensureSnapLoaded, syncMidtransStatus } from '../utils/midtrans';

const formatPrice = (price) => `Rp ${Number(price).toLocaleString('id-ID')}`;

export default function Checkout() {
  const [customerName, setCustomerName] = useState('');
  const [tableNumber, setTableNumber] = useState(localStorage.getItem('table_number') || '');
  const [notes, setNotes] = useState('');
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [selectedMethod, setSelectedMethod] = useState('');
  const [loading, setLoading] = useState(false);
  const [cart, setCart] = useState(readCart);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/payment-methods')
      .then((response) => {
        const visibleMethods = (Array.isArray(response.data) ? response.data : [])
          .filter((method) => method.code?.toLowerCase() !== 'midtrans');
        setPaymentMethods(visibleMethods);
        if (visibleMethods.length > 0) setSelectedMethod(String(visibleMethods[0].id));
      })
      .catch(() => Swal.fire('Metode pembayaran belum tersedia', 'Pesanan masih dapat dibuat dan dibayar melalui kasir.', 'warning'));

    api.get('/products')
      .then((response) => {
        if (!Array.isArray(response.data)) return;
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
        // Ignore silent product sync error
      });
  }, []);

  const total = cart.reduce((sum, item) => sum + (Number(item.price) * item.quantity), 0);
  const selectedPaymentMethod = paymentMethods.find((method) => String(method.id) === selectedMethod);

  const handleCheckout = async (event) => {
    event.preventDefault();
    if (!cart.length) {
      Swal.fire('Keranjang kosong', 'Tambahkan menu sebelum checkout.', 'warning');
      navigate('/menu');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/orders', {
        customer_name: customerName,
        table_number: tableNumber.trim() || null,
        notes,
        items: cart.map((item) => ({ product_id: Number(item.id), quantity: Number(item.quantity) })),
      });

      const { order, access_token: accessToken } = response.data;
      localStorage.setItem(`order_token_${order.order_number}`, accessToken);
      localStorage.setItem('table_number', tableNumber.trim());

      const selectedPaymentMethod = paymentMethods.find((method) => String(method.id) === selectedMethod);

      if (selectedPaymentMethod?.code?.toLowerCase() === 'zeny_qris') {
        await api.post(
          '/zeny/qris',
          { order_id: order.id },
          { headers: { 'X-Order-Access-Token': accessToken } },
        );
        saveCart([]);
        setCart([]);
        await Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'QRIS Zeny siap dipindai!', showConfirmButton: false, timer: 1400 });
        navigate(`/order-status/${order.order_number}`);
        return;
      }

      if (selectedPaymentMethod?.code?.toLowerCase() === 'midtrans') {
        const tokenResponse = await api.post(
          '/midtrans/token',
          { order_id: order.id },
          { headers: { 'X-Order-Access-Token': accessToken } },
        );
        const snapToken = tokenResponse.data.token;
        const snap = await ensureSnapLoaded();

        snap.pay(snapToken, {
          onSuccess: async () => {
            saveCart([]);
            setCart([]);
            await syncMidtransStatus(order.order_number, accessToken);
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Pembayaran berhasil!', showConfirmButton: false, timer: 1400 });
            navigate(`/order-status/${order.order_number}`);
          },
          onPending: async () => {
            saveCart([]);
            setCart([]);
            await syncMidtransStatus(order.order_number, accessToken);
            Swal.fire({ toast: true, position: 'top-end', icon: 'info', title: 'Menunggu pembayaran', showConfirmButton: false, timer: 1400 });
            navigate(`/order-status/${order.order_number}`);
          },
          onError: async () => {
            await syncMidtransStatus(order.order_number, accessToken);
            Swal.fire('Pembayaran gagal', 'Silakan coba lagi atau hubungi kasir.', 'error');
          },
          onClose: async () => {
            saveCart([]);
            setCart([]);
            await syncMidtransStatus(order.order_number, accessToken);
            navigate(`/order-status/${order.order_number}`);
          },
        });
        return;
      }

      saveCart([]);
      setCart([]);

      let paymentPending = false;
      if (selectedMethod) {
        try {
          await api.post('/payments', {
            order_id: order.id,
            payment_method_id: selectedMethod,
            amount: order.total_amount,
          });
        } catch {
          paymentPending = true;
        }
      }

      if (paymentPending) {
        await Swal.fire('Pesanan diterima', 'Pesanan berhasil dibuat, tetapi metode pembayaran belum tercatat. Silakan konfirmasi ke kasir.', 'warning');
      } else {
        await Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Pesanan berhasil dibuat!', showConfirmButton: false, timer: 1400 });
      }
      navigate(`/order-status/${order.order_number}`);
    } catch (error) {
      const validationErrors = error.response?.data?.errors;
      const hasItemError = error.response?.status === 422
        && validationErrors
        && Object.keys(validationErrors).some((key) => key.startsWith('items.'));

      if (hasItemError) {
        try {
          const productsResponse = await api.get('/products');
          if (Array.isArray(productsResponse.data)) {
            const { cart: synced } = reconcileCartWithProducts(readCart(), productsResponse.data);
            saveCart(synced);
            setCart(synced);
          }
        } catch {
          // Ignore follow-up product fetch error
        }
        Swal.fire(
          'Menu di keranjang diperbarui',
          'Beberapa menu sudah tidak tersedia atau berubah. Silakan periksa kembali keranjang lalu coba checkout lagi.',
          'warning',
        );
      } else {
        Swal.fire('Checkout gagal', error.response?.data?.message || 'Pesanan belum dapat dibuat. Periksa koneksi lalu coba lagi.', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!cart.length) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f4ec] px-4 text-[#3d2718]">
        <div className="w-full max-w-md rounded-[2rem] border border-[#e7e5db] bg-white p-8 text-center shadow-sm">
          <Coffee className="mx-auto text-[#9b918a]" size={38} />
          <h1 className="mt-4 text-xl font-black">Keranjangmu kosong</h1>
          <p className="mt-2 text-sm text-[#908984]">Pilih menu dulu, ya.</p>
          <Link to="/menu" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#3d2718] px-6 py-3 font-bold text-white">Pilih menu <ArrowRight size={17} /></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f4ec] px-4 py-8 text-[#3d2718] sm:px-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <Link to="/cart" className="inline-flex items-center gap-2 text-sm font-bold text-[#827973] transition hover:text-[#3d2718]"><ArrowLeft size={17} /> Kembali ke keranjang</Link>
        <div className="mt-7"><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#bd7446]">Satu langkah lagi</p><h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">Selesaikan pesanan</h1></div>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_350px]">
          <form onSubmit={handleCheckout} className="space-y-5">
            <section className="rounded-[2rem] border border-[#e7e5db] bg-white p-6 shadow-sm sm:p-8">
              <h2 className="flex items-center gap-2 text-lg font-extrabold"><MapPin size={19} className="text-[#bd7446]" /> Detail pesanan</h2>
              <div className="mt-6 space-y-5">
                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-[#645a52]">Nama pemesan</span>
                  <input type="text" autoComplete="name" placeholder="Nama kamu" className="w-full rounded-xl border border-[#e5e0dc] bg-[#fbfbf8] px-4 py-3.5 text-[#3d2718] outline-none transition focus:border-[#928379] focus:ring-4 focus:ring-[#eee9e5]" value={customerName} onChange={(event) => setCustomerName(event.target.value)} required />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-[#645a52]">Nomor meja <span className="font-medium text-[#9b9590]">(opsional)</span></span>
                  <input type="text" placeholder="Contoh: 4" className="w-full rounded-xl border border-[#e5e0dc] bg-[#fbfbf8] px-4 py-3.5 text-[#3d2718] outline-none transition focus:border-[#928379] focus:ring-4 focus:ring-[#eee9e5]" value={tableNumber} onChange={(event) => setTableNumber(event.target.value)} />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-[#645a52]">Catatan untuk dapur <span className="font-medium text-[#9b9590]">(opsional)</span></span>
                  <textarea rows="3" placeholder="Contoh: es dipisah, tidak pedas..." className="w-full resize-y rounded-xl border border-[#e5e0dc] bg-[#fbfbf8] px-4 py-3.5 text-[#3d2718] outline-none transition focus:border-[#928379] focus:ring-4 focus:ring-[#eee9e5]" value={notes} onChange={(event) => setNotes(event.target.value)} />
                </label>
              </div>
            </section>

            <section className="rounded-[2rem] border border-[#e7e5db] bg-white p-6 shadow-sm sm:p-8">
              <h2 className="flex items-center gap-2 text-lg font-extrabold"><CreditCard size={19} className="text-[#bd7446]" /> Metode pembayaran</h2>
              {paymentMethods.length ? (
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {paymentMethods.map((method) => (
                    <label key={method.id} className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${String(selectedMethod) === String(method.id) ? 'border-[#7b6759] bg-[#f5f1ee]' : 'border-[#e8e8df] bg-white hover:border-[#d0c8c3]'}`}>
                      <input type="radio" name="payment_method" value={method.id} checked={String(selectedMethod) === String(method.id)} onChange={() => setSelectedMethod(String(method.id))} className="mt-1 accent-[#5d4331]" />
                      <span><span className="block font-bold">{method.name}</span>{method.account_number && <span className="mt-1 block text-xs text-[#918b87]">Rek: {method.account_number}</span>}</span>
                    </label>
                  ))}
                </div>
              ) : <p className="mt-4 rounded-xl bg-[#f7f4ec] p-4 text-sm leading-6 text-[#837d78]">Pembayaran dapat dilakukan melalui kasir setelah pesanan dibuat.</p>}
              {selectedPaymentMethod?.code?.toLowerCase() === 'qris' && (
                <div className="mt-5 rounded-2xl border border-[#e7e5db] bg-[#fbfaf6] p-5 text-center">
                  <h3 className="font-extrabold">QRIS Dinamis</h3>
                  {selectedPaymentMethod.qris_static_payload ? (
                    <p className="mt-2 text-sm leading-6 text-[#746c66]">
                      Kode <strong>QRIS Dinamis</strong> dengan nominal otomatis{' '}
                      <strong>{formatPrice(total)}</strong> (ditambah kode unik verifikasi jika ada)
                      akan langsung ditampilkan setelah Anda menekan <strong>Buat pesanan</strong>.
                    </p>
                  ) : selectedPaymentMethod.qr_image ? (
                    <>
                      <img
                        src={assetUrl(selectedPaymentMethod.qr_image)}
                        alt="QRIS Cafe Dejavu"
                        className="mx-auto mt-4 h-64 w-64 max-w-full rounded-xl bg-white object-contain p-3"
                      />
                      <p className="mt-3 text-sm text-[#746c66]">
                        Pastikan nominal pembayaran sesuai total tagihan: {formatPrice(total)}.
                      </p>
                    </>
                  ) : (
                    <p className="mt-3 text-sm leading-6 text-[#746c66]">
                      QRIS belum dikonfigurasi. Silakan hubungi kasir untuk menyelesaikan pembayaran.
                    </p>
                  )}
                </div>
              )}
            </section>
            <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#3d2718] py-4 font-bold text-white shadow-lg shadow-[#3d2718]/15 transition hover:bg-[#533824] disabled:cursor-wait disabled:opacity-60">
              {loading ? 'Memproses pesanan...' : <>Buat pesanan <ArrowRight size={18} /></>}
            </button>
          </form>

          <aside className="rounded-[2rem] border border-[#e7e5db] bg-white p-6 shadow-sm lg:sticky lg:top-8">
            <h2 className="text-lg font-extrabold">Ringkasan pesanan</h2>
            {tableNumber && <p className="mt-2 text-sm text-[#827973]">Untuk Meja {tableNumber}</p>}
            <div className="mt-5 max-h-72 space-y-4 overflow-y-auto border-y border-[#efeee8] py-5">
              {cart.map((item) => (
                <div key={item.id} className="flex justify-between gap-4 text-sm">
                  <div><p className="font-bold">{item.name}</p><p className="mt-1 text-xs text-[#9b9590]">{item.quantity} × {formatPrice(item.price)}</p></div>
                  <span className="shrink-0 font-bold">{formatPrice(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-between text-sm text-[#908984]"><span>Total item</span><span>{cart.reduce((sum, item) => sum + item.quantity, 0)}</span></div>
            <div className="mt-4 flex items-center justify-between"><span className="font-bold">Total bayar</span><span className="text-xl font-black text-[#bd7446]">{formatPrice(total)}</span></div>
            <p className="mt-5 flex items-start gap-2 text-xs leading-5 text-[#9b9590]"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#807065]" /> Detail pesananmu akan dikirim langsung ke dapur.</p>
          </aside>
        </div>
      </div>
    </div>
  );
}
