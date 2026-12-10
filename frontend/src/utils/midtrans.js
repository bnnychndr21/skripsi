import api from '../api/axios';

const SNAP_SCRIPT_URL =
  import.meta.env.VITE_MIDTRANS_IS_PRODUCTION === 'true'
    ? 'https://app.midtrans.com/snap/snap.js'
    : 'https://app.sandbox.midtrans.com/snap/snap.js';

export function ensureSnapLoaded() {
  if (typeof window !== 'undefined' && window.snap) {
    return Promise.resolve(window.snap);
  }

  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-midtrans-snap="true"], script[src*="snap.js"]');
    if (existing) {
      if (window.snap) {
        resolve(window.snap);
        return;
      }
      existing.addEventListener('load', () => resolve(window.snap), { once: true });
      existing.addEventListener('error', () => reject(new Error('Gagal memuat Midtrans Snap.')), { once: true });
      return;
    }

    const clientKey = import.meta.env.VITE_MIDTRANS_CLIENT_KEY || '';
    const script = document.createElement('script');
    script.src = SNAP_SCRIPT_URL;
    script.setAttribute('data-client-key', clientKey);
    script.setAttribute('data-midtrans-snap', 'true');
    script.async = true;
    script.onload = () => resolve(window.snap);
    script.onerror = () => reject(new Error('Gagal memuat Midtrans Snap.'));
    document.head.appendChild(script);
  });
}

export async function syncMidtransStatus(orderNumber, accessToken) {
  if (!orderNumber || !accessToken) return null;

  try {
    const response = await api.post(
      `/midtrans/status/${orderNumber}`,
      {},
      { headers: { 'X-Order-Access-Token': accessToken } },
    );
    return response.data;
  } catch {
    return null;
  }
}
