# SISTEM E-ORDER CAFE DEJAVU

Sistem pemesanan makanan dan minuman berbasis web untuk Cafe Dejavu, Jambi.

---

## TEKNOLOGI

### Backend
- Laravel 13
- PHP 8.3
- MySQL
- Laravel Sanctum (Autentikasi API)
- RESTful API

### Frontend
- React.js
- Vite
- Tailwind CSS
- React Router DOM
- Axios
- Zustand (State Management)
- SweetAlert2

---

## STRUKTUR DATABASE

**Database:** `cafe_dejavu`

### Tabel Utama
- `roles` - Role sistem (admin, kasir)
- `users` - Pengguna admin & kasir
- `categories` - Kategori produk
- `products` - Menu makanan & minuman
- `orders` - Pesanan pelanggan
- `order_items` - Detail item pesanan (snapshot produk)
- `payment_methods` - Metode pembayaran
- `payments` - Bukti pembayaran
- `settings` - Konfigurasi sistem

---

## INSTALASI

### Prasyarat
- Laragon (PHP 8.3, MySQL, phpMyAdmin)
- Composer
- Node.js & npm

### Setup Backend

```powershell
cd backend
composer install
php artisan key:generate
php artisan storage:link
php artisan config:clear
php artisan migrate --seed
php artisan serve
```

**Database:** Buat database `cafe_dejavu` di phpMyAdmin terlebih dahulu.

**Konfigurasi:** Atur `DB_DATABASE=cafe_dejavu` dan `DB_PASSWORD` di `backend/.env` sesuai password MySQL lokal. Pada instalasi Laragon yang memakai password untuk `root`, jangan biarkan `DB_PASSWORD` kosong. Jalankan `php artisan config:clear` setelah mengubah `.env`.

Gunakan `php artisan migrate --seed` untuk menyiapkan tabel dan akun staf. Perintah ini aman dijalankan ulang dan tidak menghapus data; hindari `migrate:fresh` pada database yang sudah berisi data.

### Setup Frontend

```powershell
cd frontend
npm install
npm run dev
```

**URL Frontend:** `http://localhost:5174`
**URL Backend:** `http://localhost:8000`

---

## AKUN DEFAULT

| Role  | Email                      | Password |
|-------|----------------------------|----------|
| Admin | admindejavu@gmail.com      | password |
| Kasir | kasirdejavu@gmail.com      | password |

Pelanggan tidak memerlukan akun.

---

## FITUR SISTEM

### A. PELANGGAN (Tanpa Login)
- Melihat menu produk (dengan foto, kategori, harga)
- Filter menu berdasarkan kategori
- Mengelola keranjang (tambah, kurang, hapus)
- Checkout pesanan
- Pilih metode pembayaran
- Upload bukti pembayaran
- Lihat status pesanan dengan token akses aman

### B. KASIR (Wajib Login)
- Dashboard daftar pesanan
- Pencarian pesanan (nomor/nama)
- Filter pesanan (status: pending, processing, completed)
- Update status pesanan
- Cetak struk pesanan
- Logout

### C. ADMIN (Wajib Login)
- Dashboard statistik (total pesanan, pendapatan, menu terlaris)
- CRUD Kategori
- CRUD Produk (dengan upload foto)
- Kelola semua pesanan
- Update status pesanan & pembayaran
- CRUD Metode Pembayaran
- Laporan penjualan dengan filter tanggal
- Export laporan (CSV)
- Cetak laporan
- Logout

---

## API ENDPOINTS

### Public (Customer)
```
GET    /api/categories
GET    /api/products
GET    /api/products/{id}
GET    /api/payment-methods
POST   /api/orders
GET    /api/orders/{orderNumber}          (dengan X-Order-Access-Token header)
GET    /api/orders/{orderNumber}/status   (dengan X-Order-Access-Token header)
POST   /api/payments
```

### Auth
```
POST   /api/auth/login
POST   /api/auth/logout                   (auth:sanctum)
GET    /api/auth/me                       (auth:sanctum)
```

### Cashier (Kasir)
```
GET    /api/cashier/orders                (auth:sanctum)
GET    /api/cashier/orders/{id}           (auth:sanctum)
PATCH  /api/cashier/orders/{id}/status    (auth:sanctum)
```

### Admin
```
GET    /api/admin/dashboard               (auth:sanctum + admin middleware)
GET    /api/admin/products                (CRUD lengkap)
GET    /api/admin/categories              (CRUD lengkap)
GET    /api/admin/orders                  
PATCH  /api/admin/orders/{id}/status
PATCH  /api/admin/orders/{id}/payment-status
GET    /api/admin/payment-methods         (CRUD lengkap)
GET    /api/admin/reports/sales
GET    /api/admin/reports/sales/export
```

---

## KEAMANAN

1. **Laravel Sanctum** - Token autentikasi API untuk admin & kasir
2. **Middleware Admin** - Proteksi endpoint admin menggunakan role check
3. **Access Token Hash** - Pesanan pelanggan dilindungi token unik (hashed di database)
4. **Server-side Calculation** - Total transaksi dihitung backend, tidak percaya input frontend
5. **DB Transaction** - Checkout menggunakan database transaction untuk atomicity
6. **Input Validation** - Semua endpoint tervalidasi Laravel Form Request
7. **File Upload Validation** - Foto produk & bukti bayar divalidasi (jpg/jpeg/png, max 2MB)
8. **Password Hashing** - Bcrypt untuk password user
9. **SQL Injection Prevention** - Eloquent ORM & Query Builder
10. **Environment Variables** - Kredensial di `.env`

---

## ALUR BISNIS

### Pelanggan Memesan
1. Buka website → Lihat menu
2. Tambahkan produk ke keranjang
3. Checkout (isi nama & nomor meja)
4. **Backend menghitung total dari harga database**
5. Sistem generate nomor pesanan & token akses
6. Pelanggan pilih metode pembayaran
7. Upload bukti pembayaran (opsional)
8. Akses status pesanan dengan token

### Kasir Memproses
1. Login → Dashboard kasir
2. Lihat daftar pesanan
3. Ubah status: pending → processing → completed
4. Cetak struk transaksi
5. Logout

### Admin Mengelola
1. Login → Dashboard admin
2. Pantau statistik & menu terlaris
3. Kelola kategori & produk
4. Kelola metode pembayaran
5. Update status pesanan & pembayaran
6. Lihat & export laporan penjualan
7. Logout

---

## TESTING

### Manual Testing Checklist

**Pelanggan:**
- [ ] Lihat menu & filter kategori
- [ ] Tambah produk ke keranjang
- [ ] Checkout pesanan
- [ ] Lihat status dengan token
- [ ] Token salah ditolak

**Kasir:**
- [ ] Login berhasil
- [ ] Lihat & filter pesanan
- [ ] Update status pesanan
- [ ] Cetak struk
- [ ] Logout

**Admin:**
- [ ] Login berhasil
- [ ] Dashboard tampil statistik
- [ ] CRUD kategori
- [ ] CRUD produk (dengan upload foto)
- [ ] Lihat & update pesanan
- [ ] CRUD metode pembayaran
- [ ] Lihat & export laporan
- [ ] Logout

**Keamanan:**
- [ ] Kasir tidak bisa akses `/admin`
- [ ] Pelanggan tidak bisa akses endpoint protected
- [ ] Harga tidak bisa dimanipulasi dari frontend
- [ ] Token pesanan salah ditolak

---

## TROUBLESHOOTING

### Database Error
```powershell
php artisan migrate:fresh --seed
```

### Frontend Build Error
```powershell
npm run build
```

### Port Conflict
- Backend default: `http://localhost:8000`
- Frontend default: `http://localhost:5173` atau `5174`

### Upload Error
Pastikan symlink storage sudah dibuat:
```powershell
php artisan storage:link
```

---

## STRUKTUR FOLDER

```
web_skripsi_cafe_dejavu/
├── backend/
│   ├── app/
│   │   ├── Http/Controllers/Api/
│   │   ├── Models/
│   │   └── Middleware/
│   ├── database/
│   │   ├── migrations/
│   │   └── seeders/
│   ├── routes/api.php
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── layouts/
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   └── kasir/
│   │   ├── store/
│   │   └── App.jsx
│   └── package.json
└── README.md
```

---

## CREDIT

**Sistem E-Order Cafe Dejavu**  
Dikembangkan untuk Cafe Dejavu, Jambi  
Teknologi: Laravel + React + MySQL  
Tahun: 2026

---

## SUPPORT

Untuk pertanyaan teknis atau bantuan instalasi, hubungi administrator sistem.
