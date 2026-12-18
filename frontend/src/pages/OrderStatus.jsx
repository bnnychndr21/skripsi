import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock3, Coffee, CreditCard, Loader2, RefreshCw } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Swal from 'sweetalert2';
import api, { assetUrl } from '../api/axios';
import { ensureSnapLoaded, syncMidtransStatus } from '../utils/midtrans';

const formatPrice = (price) => `Rp ${Number(price).toLocaleString('id-ID')}`;

const orderStatuses = {
  pending: { label: 'Menunggu konfirmasi', style: 'bg-amber-100 text-amber-800' },
  processing: { label: 'Sedang disiapkan', style: 'bg-blue-100 text-blue-800' },
  completed: { label: 'Selesai', style: 'bg-amber-100 text-amber-800' },
  cancelled: { label: 'Dibatalkan', style: 'bg-red-100 text-red-800' },
};

const paymentStatuses = {
  unpaid: { label: 'Belum dibayar', style: 'bg-red-100 text-red-800' },
  pending: { label: 'Menunggu pembayaran', style: 'bg-amber-100 text-amber-800' },
  paid: { label: 'Lunas', style: 'bg-amber-100 text-amber-800' },
  failed: { label: 'Pembayaran gagal', style: 'bg-red-100 text-red-800' },
};

export default function OrderStatus() {
  const { orderNumber } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const prevPaymentStatusRef = useRef(null);

  const fetchOrder = useCallback(async (shouldSyncExternal = false) => {
    const token = localStorage.getItem(`order_token_${orderNumber}`);
    const headers = token ? { 'X-Order-Access-Token': token } : {};
    const response = await api.get(`/orders/${orderNumber}`, { headers });
    let data = response.data;
    const methodCode = data?.payment?.payment_method?.code?.toLowerCase();

    if (shouldSyncExternal && token && data?.payment_status !== 'paid') {
      if (methodCode === 'midtrans') {
        await syncMidtransStatus(orderNumber, token);
        const refreshed = await api.get(`/orders/${orderNumber}`, { headers });
        data = refreshed.data;
      } else if (methodCode === 'zeny_qris') {
        try {
          await api.post(`/zeny/status/${orderNumber}`, {}, { headers });
          const refreshed = await api.get(`/orders/${orderNumber}`, { headers });
          data = refreshed.data;
        } catch {
          // Ignore transient Zeny status sync error during background poll
        }
      }
    }

    return data;
  }, [orderNumber]);

  useEffect(() => {
    let active = true;
    let timerId;
    const pollOrder = async () => {
      try {
        const current = await fetchOrder(true);
        if (active) {
          if (
            prevPaymentStatusRef.current
            && prevPaymentStatusRef.current !== 'paid'
            && current.payment_status === 'paid'
          ) {
            Swal.fire({
              toast: true,
              position: 'top-end',
              icon: 'success',
              title: 'Pembayaran lunas! Pesanan otomatis diproses.',
              showConfirmButton: false,
              timer: 3000,
            });
          }
          prevPaymentStatusRef.current = current.payment_status;
          setOrder(current);
          setError(false);

          const methodCode = current.payment?.payment_method?.code?.toLowerCase();
          const isWaitingZenyQr = methodCode === 'zeny_qris'
            && current.payment_status !== 'paid'
            && !current.payment?.qris_dynamic_payload;
          const isWaitingNativeQris = methodCode === 'qris'
            && current.payment_status !== 'paid';
          const pollMs = isWaitingZenyQr ? 1500 : isWaitingNativeQris ? 3000 : 5000;
          timerId = setTimeout(pollOrder, pollMs);
        }
      } catch {
        if (active) {
          setError(true);
          timerId = setTimeout(pollOrder, 5000);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    pollOrder();
    return () => {
      active = false;
      clearTimeout(timerId);
    };
  }, [fetchOrder]);

  const handlePayWithMidtrans = async () => {
    if (!order) return;
    const token = localStorage.getItem(`order_token_${orderNumber}`);
    if (!token) {
      Swal.fire('Akses ditolak', 'Token pesanan tidak ditemukan di perangkat ini.', 'error');
      return;
    }

    setPaying(true);
    try {
      const response = await api.post(
        '/midtrans/token',
        { order_id: order.id, force_new: order.payment_status === 'failed' },
        { headers: { 'X-Order-Access-Token': token } },
      );
      const snap = await ensureSnapLoaded();
      snap.pay(response.data.token, {
        onSuccess: async () => {
          const updated = await fetchOrder(true);
          setOrder(updated);
          Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Pembayaran berhasil!', showConfirmButton: false, timer: 1600 });
        },
        onPending: async () => {
          const updated = await fetchOrder(true);
          setOrder(updated);
          Swal.fire({ toast: true, position: 'top-end', icon: 'info', title: 'Menunggu pembayaran', showConfirmButton: false, timer: 1600 });
        },
        onError: async () => {
          const updated = await fetchOrder(true);
          setOrder(updated);
          Swal.fire('Pembayaran gagal', 'Silakan coba bayar kembali.', 'error');
        },
        onClose: async () => {
          const updated = await fetchOrder(true);
          setOrder(updated);
        },
      });
    } catch (err) {
      Swal.fire('Gagal membuka pembayaran', err.response?.data?.message || 'Silakan coba lagi.', 'error');
    } finally {
      setPaying(false);
    }
  };

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      const updated = await fetchOrder(true);
      setOrder(updated);
    } catch {
      Swal.fire('Gagal memeriksa status', 'Periksa koneksi lalu coba lagi.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleConfirmPayment = async () => {
    const token = localStorage.getItem(`order_token_${orderNumber}`);
    if (!token) {
      Swal.fire('Akses ditolak', 'Token pesanan tidak ditemukan di perangkat ini.', 'error');
      return;
    }

    const result = await Swal.fire({
      title: 'Konfirmasi Pembayaran',
      text: 'Sudah melakukan transfer QRIS tetapi status belum berubah? Kirim konfirmasi ke kasir (opsional lampirkan bukti bayar).',
      input: 'file',
      inputAttributes: {
        accept: 'image/jpeg,image/png,image/webp',
        'aria-label': 'Upload bukti pembayaran (opsional)',
      },
      showCancelButton: true,
      confirmButtonText: 'Kirim Konfirmasi',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#3d2718',
    });

    if (!result.isConfirmed) return;

    setConfirming(true);
    try {
      const formData = new FormData();
      if (result.value) {
        formData.append('proof_of_payment', result.value);
      }
      await api.post(`/orders/${orderNumber}/confirm-payment`, formData, {
        headers: { 'X-Order-Access-Token': token },
      });
      const updated = await fetchOrder(false);
      setOrder(updated);
      Swal.fire('Konfirmasi terkirim', 'Kasir akan segera memverifikasi pembayaran Anda.', 'success');
    } catch (err) {
      Swal.fire('Gagal mengirim konfirmasi', err.response?.data?.message || 'Silakan coba lagi.', 'error');
    } finally {
      setConfirming(false);
    }
  };

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-[#f7f4ec]"><div className="h-56 w-full max-w-lg animate-pulse rounded-[2rem] bg-[#e8e8df]" /></div>;
  }

  if (!order) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f4ec] px-4 text-center text-[#3d2718]">
        <div className="max-w-md rounded-[2rem] border border-[#e7e5db] bg-white p-8 shadow-sm">
          <Coffee className="mx-auto text-[#9b918a]" size={38} />
          <h1 className="mt-4 text-xl font-black">{error ? 'Status pesanan belum dapat dimuat' : 'Pesanan tidak ditemukan'}</h1>
          <p className="mt-2 text-sm leading-6 text-[#908984]">{error ? 'Periksa koneksi internet. Halaman akan mencoba kembali secara otomatis.' : 'Pastikan tautan pesanan yang kamu buka sudah benar.'}</p>
          <Link to="/menu" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#3d2718] px-6 py-3 font-bold text-white"><ArrowLeft size={17} /> Kembali ke menu</Link>
        </div>
      </div>
    );
  }

  const orderStatus = orderStatuses[order.status] || { label: order.status, style: 'bg-slate-100 text-slate-700' };
  const paymentStatus = paymentStatuses[order.payment_status] || { label: order.payment_status, style: 'bg-slate-100 text-slate-700' };
  const paymentMethod = order.payment?.payment_method;
  const isQrisPayment = paymentMethod?.code?.toLowerCase() === 'qris';
  const isZenyQrisPayment = paymentMethod?.code?.toLowerCase() === 'zeny_qris';
  const isMidtransPayment = paymentMethod?.code?.toLowerCase() === 'midtrans';

  return (
    <div className="min-h-screen bg-[#f7f4ec] px-4 py-8 text-[#3d2718] sm:px-8 sm:py-12">
      <article className="mx-auto max-w-2xl overflow-hidden rounded-[2rem] border border-[#e7e5db] bg-white shadow-sm">
        <header className="bg-[#3d2718] px-6 py-8 text-center text-white sm:px-10">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#f5bd68]"><CheckCircle2 size={26} /></span>
          <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-[#f5bd68]">Cafe Dejavu</p>
          <h1 className="mt-1 text-3xl font-black">Pesanan diterima</h1>
          <p className="mt-2 text-sm text-white/65">Kami akan memperbarui status pesananmu secara otomatis.</p>
        </header>

        <div className="p-6 sm:p-9">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-[#f7f7f2] p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-[#9b9590]">Nomor pesanan</p><p className="mt-1 font-extrabold">{order.order_number}</p></div>
            <div className="rounded-2xl bg-[#f7f7f2] p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-[#9b9590]">Pemesan</p><p className="mt-1 truncate font-extrabold">{order.customer_name}</p></div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#eeece3] p-4"><p className="mb-2 text-xs font-bold text-[#908984]">Status pesanan</p><span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${orderStatus.style}`}><Clock3 size={13} /> {orderStatus.label}</span></div>
            <div className="rounded-2xl border border-[#eeece3] p-4"><p className="mb-2 text-xs font-bold text-[#908984]">Pembayaran</p><span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${paymentStatus.style}`}>{paymentStatus.label}</span></div>
          </div>

          {isZenyQrisPayment && order.payment_status !== 'paid' && (
            <section className="mt-6 rounded-2xl border border-[#e7e5db] bg-[#fbfaf6] p-5 text-center sm:p-6">
              <h2 className="font-extrabold">Bayar dengan QRIS</h2>
              <p className="mt-2 text-sm text-[#746c66]">
                Total pembayaran:{' '}
                <strong className="text-[#3d2718]">
                  {formatPrice(order.payment?.payable_amount ?? order.total_amount)}
                </strong>
              </p>

              {(order.payment?.qris_dynamic_payload || order.payment?.zeny_payment_url) ? (
                <div className="mx-auto mt-4 inline-block rounded-2xl bg-white p-4 shadow-sm">
                  <QRCodeSVG
                    value={order.payment.qris_dynamic_payload || order.payment.zeny_payment_url}
                    size={224}
                    includeMargin
                  />
                </div>
              ) : (
                <div className="mx-auto mt-4 flex max-w-xs flex-col items-center rounded-2xl border border-dashed border-[#ded7ce] bg-white p-6">
                  <Loader2 size={28} className="animate-spin text-[#bd7446]" />
                  <p className="mt-3 text-xs font-semibold text-[#746c66]">
                    Sedang menyiapkan kode QRIS dari Zeny...
                  </p>
                </div>
              )}

              <div className="mt-4 flex items-center justify-center gap-2 text-xs font-semibold text-[#827973]">
                <Loader2 size={15} className="animate-spin text-[#bd7446]" />
                <span>Menunggu pembayaran QRIS otomatis...</span>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleManualSync}
                  disabled={syncing}
                  className="inline-flex items-center gap-2 rounded-full border border-[#d9d2c9] bg-white px-4 py-2.5 text-sm font-bold text-[#645a52] transition hover:bg-[#f7f7f2] disabled:opacity-60"
                >
                  <RefreshCw size={15} className={syncing ? 'animate-spin' : ''} /> {syncing ? 'Memeriksa...' : 'Cek Status'}
                </button>
              </div>
            </section>
          )}

          {isMidtransPayment && order.payment_status !== 'paid' && (
            <section className="mt-6 rounded-2xl border border-[#e7e5db] bg-[#fbfaf6] p-5 text-center sm:p-6">
              <h2 className="font-extrabold">Pembayaran Otomatis (Midtrans)</h2>
              <p className="mt-2 text-sm text-[#746c66]">
                Selesaikan pembayaran melalui QRIS, e-wallet, atau virtual account. Status pesanan akan terverifikasi otomatis.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handlePayWithMidtrans}
                  disabled={paying}
                  className="inline-flex items-center gap-2 rounded-full bg-[#3d2718] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#2a1a10] disabled:opacity-60"
                >
                  <CreditCard size={16} /> {paying ? 'Membuka pembayaran...' : 'Bayar Sekarang'}
                </button>
                <button
                  type="button"
                  onClick={handleManualSync}
                  disabled={syncing}
                  className="inline-flex items-center gap-2 rounded-full border border-[#d9d2c9] bg-white px-4 py-2.5 text-sm font-bold text-[#645a52] transition hover:bg-[#f7f7f2] disabled:opacity-60"
                >
                  <RefreshCw size={15} className={syncing ? 'animate-spin' : ''} /> {syncing ? 'Memeriksa...' : 'Cek Status'}
                </button>
              </div>
            </section>
          )}

          {isQrisPayment && order.payment_status !== 'paid' && (
            <section className="mt-6 rounded-2xl border border-[#e7e5db] bg-[#fbfaf6] p-5 text-center sm:p-6">
              <h2 className="font-extrabold">Bayar dengan QRIS Dinamis</h2>
              <p className="mt-2 text-sm text-[#746c66]">
                Nominal pembayaran:{' '}
                <strong className="text-[#3d2718]">
                  {formatPrice(order.payment?.payable_amount ?? order.total_amount)}
                </strong>
              </p>
              {Number(order.payment?.unique_code) > 0 && (
                <p className="mt-1 text-xs text-[#827973]">
                  (Subtotal {formatPrice(order.total_amount)} + kode unik Rp {order.payment.unique_code} untuk verifikasi otomatis)
                </p>
              )}

              {order.payment?.qris_dynamic_payload ? (
                <div className="mx-auto mt-4 inline-block rounded-2xl bg-white p-4 shadow-sm">
                  <QRCodeSVG
                    value={order.payment.qris_dynamic_payload}
                    size={224}
                    includeMargin
                  />
                </div>
              ) : paymentMethod.qr_image ? (
                <img
                  src={assetUrl(paymentMethod.qr_image)}
                  alt="QRIS Cafe Dejavu"
                  className="mx-auto mt-4 h-64 w-64 max-w-full rounded-xl bg-white object-contain p-3"
                />
              ) : (
                <p className="mt-3 text-sm leading-6 text-[#746c66]">
                  QRIS belum dikonfigurasi. Silakan hubungi kasir untuk menyelesaikan pembayaran.
                </p>
              )}

              <div className="mt-4 flex items-center justify-center gap-2 text-xs font-semibold text-[#827973]">
                <Loader2 size={15} className="animate-spin text-[#bd7446]" />
                <span>Menunggu konfirmasi pembayaran otomatis...</span>
              </div>

              <div className="mt-3 flex justify-center">
                <button
                  type="button"
                  onClick={handleManualSync}
                  disabled={syncing}
                  className="inline-flex items-center gap-2 rounded-full border border-[#d9d2c9] bg-white px-4 py-2 text-xs font-bold text-[#645a52] transition hover:bg-[#f7f7f2] disabled:opacity-60"
                >
                  <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} /> {syncing ? 'Memeriksa...' : 'Cek Status'}
                </button>
              </div>

              {order.payment?.confirmed_by_customer_at ? (
                <p className="mt-4 inline-flex rounded-full bg-amber-100 px-4 py-2 text-xs font-bold text-amber-800">
                  Konfirmasi pembayaran telah dikirim. Menunggu verifikasi kasir.
                </p>
              ) : (
                <div className="mt-4">
                  <p className="mb-2 text-xs text-[#908984]">
                    Notifikasi pembayaran terasa terlalu lama?
                  </p>
                  <button
                    type="button"
                    onClick={handleConfirmPayment}
                    disabled={confirming}
                    className="inline-flex items-center gap-2 rounded-full border border-[#3d2718] bg-white px-5 py-2.5 text-sm font-bold text-[#3d2718] transition hover:bg-[#3d2718] hover:text-white disabled:opacity-60"
                  >
                    {confirming ? 'Mengirim...' : 'Konfirmasi Pembayaran'}
                  </button>
                </div>
              )}
            </section>
          )}

          <section className="mt-8">
            <h2 className="border-b border-[#efeee8] pb-3 font-extrabold">Rincian menu</h2>
            <div className="mt-4 space-y-4">
              {order.order_items?.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-4 text-sm">
                  <div><p className="font-bold">{item.product_name}</p><p className="mt-1 text-xs text-[#9b9590]">{item.quantity} × {formatPrice(item.price)}</p></div>
                  <p className="shrink-0 font-bold">{formatPrice(item.subtotal)}</p>
                </div>
              ))}
            </div>
          </section>

          {order.notes && <p className="mt-6 rounded-2xl bg-[#f7f4ec] p-4 text-sm leading-6 text-[#746c66]"><strong>Catatan:</strong> {order.notes}</p>}
          <div className="mt-6 flex items-center justify-between rounded-2xl bg-[#f5f1ee] p-5"><span className="font-bold">Total tagihan</span><span className="text-xl font-black text-[#bd7446]">{formatPrice(order.total_amount)}</span></div>
          <div className="mt-8 text-center"><Link to="/menu" className="inline-flex items-center gap-2 rounded-full border border-[#e5e0dc] px-5 py-3 text-sm font-bold text-[#645a52] transition hover:bg-[#f7f7f2]"><ArrowLeft size={16} /> Kembali ke menu</Link></div>
        </div>
      </article>
    </div>
  );
}
