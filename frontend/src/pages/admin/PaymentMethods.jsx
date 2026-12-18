import React, { useCallback, useEffect, useState } from 'react';
import jsQR from 'jsqr';
import { QRCodeSVG } from 'qrcode.react';
import Swal from 'sweetalert2';
import { Check, Copy, Power, QrCode, RefreshCw, Smartphone, Upload } from 'lucide-react';
import api, { assetUrl } from '../../api/axios';

const decodeQrFromFile = (file) =>
  new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const tryDecode = (width, height) => {
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) return null;
          ctx.drawImage(img, 0, 0, width, height);
          const imageData = ctx.getImageData(0, 0, width, height);
          const decoded = jsQR(imageData.data, width, height, {
            inversionAttempts: 'attemptBoth',
          });
          return decoded?.data || null;
        };

        let result = tryDecode(img.naturalWidth, img.naturalHeight);
        if (!result && (img.naturalWidth > 1000 || img.naturalHeight > 1000)) {
          const scale = Math.min(1000 / img.naturalWidth, 1000 / img.naturalHeight);
          result = tryDecode(
            Math.max(1, Math.round(img.naturalWidth * scale)),
            Math.max(1, Math.round(img.naturalHeight * scale)),
          );
        }

        resolve(result);
      } catch {
        resolve(null);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };

    img.src = objectUrl;
  });

export default function AdminPaymentMethods() {
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [qrisMethod, setQrisMethod] = useState(null);
  const [qrisName, setQrisName] = useState('QRIS');
  const [qrisPayload, setQrisPayload] = useState('');
  const [qrisActive, setQrisActive] = useState(true);
  const [selectedFile, setSelectedFile] = useState(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState('');
  const [decodeStatus, setDecodeStatus] = useState(null);

  const [previewAmount, setPreviewAmount] = useState('25000');
  const [previewPayload, setPreviewPayload] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);

  const [copiedField, setCopiedField] = useState('');

  const webhookUrl = `${window.location.origin}/api/qris/webhook`;

  const fetchMethods = useCallback(async () => {
    try {
      const res = await api.get('/admin/payment-methods');
      const list = Array.isArray(res.data) ? res.data : [];
      setMethods(list);

      const qris = list.find((m) => m.code?.toLowerCase() === 'qris') || null;
      setQrisMethod(qris);
      if (qris) {
        setQrisName(qris.name || 'QRIS');
        setQrisPayload(qris.qris_static_payload || '');
        setQrisActive(Boolean(qris.is_active));
      }
    } catch {
      Swal.fire('Gagal', 'Tidak dapat memuat metode pembayaran.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMethods();
  }, [fetchMethods]);

  useEffect(() => () => {
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
  }, [localPreviewUrl]);

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setSelectedFile(file);
    setLocalPreviewUrl(URL.createObjectURL(file));
    setDecodeStatus({ type: 'info', text: 'Membaca kode QR dari gambar...' });

    const decoded = await decodeQrFromFile(file);
    if (decoded) {
      setQrisPayload(decoded);
      setPreviewPayload('');
      setDecodeStatus({
        type: 'success',
        text: 'Payload QRIS statis berhasil diekstrak otomatis dari gambar.',
      });
    } else {
      setDecodeStatus({
        type: 'warning',
        text: 'QR pada gambar tidak terbaca otomatis. Anda tetap bisa menempelkan string EMVCo QRIS secara manual di bawah.',
      });
    }
  };

  const handleSaveQris = async (event) => {
    event.preventDefault();
    setSaving(true);

    try {
      const formData = new FormData();
      formData.append('name', qrisName.trim() || 'QRIS');
      formData.append('code', 'qris');
      formData.append('qris_static_payload', qrisPayload.trim());
      formData.append('is_active', qrisActive ? '1' : '0');
      if (selectedFile) {
        formData.append('qr_image', selectedFile);
      }

      if (qrisMethod) {
        formData.append('_method', 'PUT');
        await api.post(`/admin/payment-methods/${qrisMethod.id}`, formData);
      } else {
        await api.post('/admin/payment-methods', formData);
      }

      setSelectedFile(null);
      await fetchMethods();
      Swal.fire('Sukses', 'Konfigurasi QRIS Dinamis berhasil disimpan.', 'success');
    } catch (error) {
      const validationErrors = error.response?.data?.errors;
      const detail = validationErrors
        ? Object.values(validationErrors).flat().join('\n')
        : error.response?.data?.message || 'Gagal menyimpan konfigurasi QRIS.';
      Swal.fire('Gagal', detail, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleGeneratePreview = async () => {
    if (!qrisPayload.trim()) {
      Swal.fire('Payload kosong', 'Upload gambar QRIS atau isi payload EMVCo terlebih dahulu.', 'warning');
      return;
    }

    const numericAmount = Number(previewAmount);
    if (!numericAmount || numericAmount < 1) {
      Swal.fire('Nominal tidak valid', 'Masukkan nominal minimal Rp 1.', 'warning');
      return;
    }

    setPreviewLoading(true);
    try {
      const res = await api.post('/admin/payment-methods/preview-qris', {
        qris_static_payload: qrisPayload.trim(),
        amount: numericAmount,
      });
      setPreviewPayload(res.data.dynamic_payload || '');
    } catch (error) {
      Swal.fire('Gagal', error.response?.data?.message || 'Tidak dapat membuat preview QRIS dinamis.', 'error');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleToggleMethod = async (method) => {
    try {
      await api.put(`/admin/payment-methods/${method.id}`, {
        name: method.name,
        code: method.code,
        account_number: method.account_number || null,
        account_name: method.account_name || null,
        qris_static_payload: method.qris_static_payload || null,
        is_active: !method.is_active,
      });
      await fetchMethods();
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: `${method.name} ${!method.is_active ? 'diaktifkan' : 'dinonaktifkan'}`,
        showConfirmButton: false,
        timer: 1500,
      });
    } catch (error) {
      Swal.fire('Gagal', error.response?.data?.message || 'Tidak dapat mengubah status metode.', 'error');
    }
  };

  const handleCopy = async (value, key) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      setTimeout(() => setCopiedField(''), 1800);
    } catch {
      Swal.fire('Info', `Salin manual: ${value}`, 'info');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 p-8 animate-pulse">
        <div className="h-9 w-72 bg-slate-800 rounded mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="h-96 bg-slate-900 border border-slate-800 rounded-2xl" />
          <div className="h-96 bg-slate-900 border border-slate-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  const savedQrImageUrl = qrisMethod?.qr_image ? assetUrl(qrisMethod.qr_image) : '';
  const displayedQrImage = localPreviewUrl || savedQrImageUrl;

  return (
    <div className="min-h-screen bg-slate-950 p-8 text-slate-100">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-100">Pembayaran & QRIS Dinamis</h1>
        <p className="text-sm text-slate-400 mt-1">
          Upload QRIS statis merchant untuk diubah otomatis menjadi QRIS dinamis saat checkout, lalu verifikasi otomatis lewat webhook Android.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Section 1: Konfigurasi QRIS Dinamis */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg">
          <div className="flex items-center gap-2 mb-6">
            <QrCode className="text-amber-400" size={22} />
            <h2 className="text-xl font-bold text-slate-100">Konfigurasi QRIS Dinamis</h2>
          </div>

          <form onSubmit={handleSaveQris} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Nama Tampilan di Checkout</label>
              <input
                type="text"
                value={qrisName}
                onChange={(e) => setQrisName(e.target.value)}
                placeholder="QRIS"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Upload Gambar QRIS Statis</label>
              <label className="flex items-center justify-center gap-2 cursor-pointer rounded-xl border border-dashed border-slate-600 bg-slate-800/60 px-4 py-4 text-sm font-semibold text-slate-200 hover:border-amber-400 hover:bg-slate-800 transition">
                <Upload size={18} className="text-amber-400" />
                <span>{selectedFile ? selectedFile.name : 'Pilih gambar QRIS (JPG / PNG / WebP)'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {decodeStatus && (
                <p
                  className={`mt-2 text-xs rounded-lg px-3 py-2 ${
                    decodeStatus.type === 'success'
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      : decodeStatus.type === 'warning'
                        ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                        : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {decodeStatus.text}
                </p>
              )}

              {displayedQrImage && (
                <div className="mt-3 flex items-center gap-4 rounded-xl bg-slate-800/60 border border-slate-700/60 p-3">
                  <img
                    src={displayedQrImage}
                    alt="QRIS Statis Merchant"
                    className="h-24 w-24 rounded-lg bg-white object-contain p-1.5"
                  />
                  <div className="text-xs text-slate-400">
                    <p className="font-semibold text-slate-200">Gambar QRIS Statis</p>
                    <p className="mt-1">Digunakan sebagai fallback jika payload dinamis belum tersedia.</p>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">
                Payload String QRIS Statis (EMVCo)
              </label>
              <textarea
                rows={4}
                value={qrisPayload}
                onChange={(e) => {
                  setQrisPayload(e.target.value);
                  setPreviewPayload('');
                }}
                placeholder="00020101021126..."
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-100 focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              />
              <p className="text-xs text-slate-400 mt-1">
                Terisi otomatis dari gambar QRIS, atau tempel manual string EMVCo merchant Anda.
              </p>
            </div>

            <label className="flex items-center gap-3 rounded-xl bg-slate-800/60 border border-slate-700/60 px-4 py-3 cursor-pointer">
              <input
                type="checkbox"
                checked={qrisActive}
                onChange={(e) => setQrisActive(e.target.checked)}
                className="h-4 w-4 accent-amber-500"
              />
              <span className="text-sm font-semibold text-slate-200">
                Aktifkan QRIS Dinamis di Checkout
              </span>
            </label>

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-amber-600 text-white py-3 rounded-xl font-bold hover:bg-amber-500 transition disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan Konfigurasi QRIS'}
            </button>
          </form>
        </div>

        {/* Section 2 & 3: Test Preview + Webhook Android */}
        <div className="space-y-8">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg">
            <h2 className="text-xl font-bold text-slate-100 mb-2">Test & Preview QRIS Dinamis</h2>
            <p className="text-xs text-slate-400 mb-4">
              Uji konversi payload statis menjadi QRIS dinamis dengan nominal tertentu, lalu coba scan dari aplikasi e-wallet/m-banking.
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="number"
                min="1"
                value={previewAmount}
                onChange={(e) => setPreviewAmount(e.target.value)}
                placeholder="Nominal (Rp)"
                className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              />
              <button
                type="button"
                onClick={handleGeneratePreview}
                disabled={previewLoading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-700 px-4 py-2 text-sm font-bold text-white hover:bg-slate-600 transition disabled:opacity-60"
              >
                <RefreshCw size={15} className={previewLoading ? 'animate-spin' : ''} />
                {previewLoading ? 'Memproses...' : 'Generate Preview QRIS'}
              </button>
            </div>

            {previewPayload && (
              <div className="mt-5 flex flex-col items-center rounded-2xl bg-slate-800/60 border border-slate-700/60 p-5">
                <div className="rounded-2xl bg-white p-3 shadow">
                  <QRCodeSVG value={previewPayload} size={208} includeMargin />
                </div>
                <p className="mt-3 text-sm font-bold text-amber-300">
                  Nominal Terkunci: Rp {Number(previewAmount || 0).toLocaleString('id-ID')}
                </p>
                <p className="mt-1 max-w-full break-all text-center font-mono text-[11px] text-slate-400">
                  {previewPayload}
                </p>
              </div>
            )}
          </div>

          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg">
            <div className="flex items-center gap-2 mb-3">
              <Smartphone className="text-emerald-400" size={20} />
              <h2 className="text-xl font-bold text-slate-100">Integrasi Webhook Android (qris-redirect)</h2>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Aplikasi Android membaca notifikasi pembayaran masuk (mis. GoPay Merchant) dan meneruskannya ke backend untuk menandai pesanan lunas otomatis.
            </p>

            <div className="space-y-3 text-xs">
              <div className="rounded-xl bg-slate-800/70 border border-slate-700/60 p-3">
                <p className="text-slate-400 mb-1">URL Webhook Backend</p>
                <div className="flex items-center justify-between gap-2">
                  <code className="text-emerald-300 break-all">{webhookUrl}</code>
                  <button
                    type="button"
                    onClick={() => handleCopy(webhookUrl, 'url')}
                    className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-slate-700 px-2.5 py-1.5 font-semibold text-slate-100 hover:bg-slate-600"
                  >
                    {copiedField === 'url' ? <Check size={14} /> : <Copy size={14} />}
                    {copiedField === 'url' ? 'Disalin' : 'Salin'}
                  </button>
                </div>
                <p className="text-slate-400 mt-2">
                  Production homelab: <code className="text-slate-200">https://dejavu.lingkara.my.id/api/qris/webhook</code>
                </p>
              </div>

              <div className="rounded-xl bg-slate-800/70 border border-slate-700/60 p-3">
                <p className="text-slate-400 mb-1">Header Secret</p>
                <code className="text-amber-300">X-Qris-Webhook-Secret</code>
                <p className="text-slate-400 mt-1">
                  Samakan nilainya dengan <code className="text-slate-200">QRIS_WEBHOOK_SECRET</code> di <code className="text-slate-200">backend/.env</code>.
                </p>
              </div>

              <ul className="list-disc pl-5 space-y-1 text-slate-300">
                <li>Aktifkan izin <strong>Notification Listener</strong> di HP Android untuk aplikasi QRIS Redirect.</li>
                <li>Isi target package (default: <code className="text-slate-200">com.gojek.merchant</code>).</li>
                <li>Gunakan tombol <strong>Test Webhook</strong> di aplikasi untuk memastikan respon HTTP 200.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Section 4: Daftar Metode Pembayaran */}
      <div className="mt-8 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg">
        <h2 className="text-xl font-bold text-slate-100 mb-4">Daftar Metode Pembayaran</h2>
        {methods.filter((method) => method.code?.toLowerCase() !== 'midtrans').length === 0 ? (
          <p className="text-sm text-slate-400">Belum ada metode pembayaran.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {methods
              .filter((method) => method.code?.toLowerCase() !== 'midtrans')
              .map((method) => (
              <div
                key={method.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-slate-800/50 border border-slate-700/50 p-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-100 truncate">{method.name}</h3>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        method.is_active
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-slate-700 text-slate-300'
                      }`}
                    >
                      {method.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">Kode: {method.code}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleMethod(method)}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    method.is_active
                      ? 'bg-red-500/20 text-red-300 border border-red-500/30 hover:bg-red-500/30'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30'
                  }`}
                >
                  <Power size={13} />
                  {method.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
