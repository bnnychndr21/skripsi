# Cafe Dejavu E-Order

## Menjalankan aplikasi

1. Jalankan backend Laravel di port `8000`.
2. Dari folder `frontend`, jalankan `npm install` (jika dependency belum terpasang), lalu `npm run dev -- --host 0.0.0.0`.
3. Buka alamat Vite di browser. Login sebagai admin dan buka **QR Code Meja** untuk mencetak QR.

QR menyimpan alamat halaman menu yang sedang dibuka beserta nomor meja. Saat pelanggan scan, menu menunjukkan meja tersebut dan pesanan checkout akan membawa nomor mejanya.

## Menggunakan QR dari ponsel

Komputer dan ponsel harus dapat mengakses alamat jaringan komputer yang menjalankan aplikasi. Jangan cetak QR saat situs dibuka melalui `localhost`, karena `localhost` pada ponsel menunjuk ke ponsel itu sendiri. Buka aplikasi melalui alamat IP/domain komputer, misalnya `http://192.168.1.10:5173`, sebelum mencetak QR.

Frontend secara default mengakses API Laravel di port `8000` pada hostname yang sama. Jika backend memakai alamat atau port lain, buat `frontend/.env.local`:

```env
VITE_API_URL=http://192.168.1.10:8000/api
```

Setelah mengubah konfigurasi, mulai ulang Vite. Pastikan server backend juga menerima koneksi dari jaringan lokal dan firewall mengizinkan port yang digunakan.

## Pemeriksaan

- `npm run lint`
- `npm run build`
