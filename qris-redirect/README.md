# QRIS Redirect (Native Android App)

Aplikasi Android native (Kotlin, tanpa framework lintas platform) untuk membaca notifikasi pembayaran masuk dari **GoPay Merchant** (`com.gojek.merchant`) dan mengirim webhook otomatis ke backend Laravel Cafe Dejavu (`POST /api/qris/webhook`).

## Cara Menjalankan
1. Buka folder `qris-redirect` di **Android Studio** (biarkan Gradle sync selesai).
2. Hubungkan HP Android (atau jalankan Emulator) lalu klik **Run**.
3. Di aplikasi, tekan **Aktifkan Akses Notifikasi**, lalu aktifkan izin untuk **QRIS Redirect / GoPay Merchant Listener**.
4. **URL Webhook Backend** secara default sudah mengarah ke `https://dejavu.lingkara.my.id/api/qris/webhook`. Jika ingin testing lokal, Anda bisa mengubahnya:
   - Jika pakai **Emulator Android**: `http://10.0.2.2:8000/api/qris/webhook`
   - Jika pakai **HP fisik (Wi-Fi yang sama dengan laptop)**: `http://<IP-LAPTOP-KAMU>:8000/api/qris/webhook` (jalankan backend dengan `php artisan serve --host=0.0.0.0 --port=8000`)
   - Jika menggunakan **homelab / domain**: `https://dejavu.lingkara.my.id/api/qris/webhook`
5. Pastikan **Webhook Secret** sama dengan `QRIS_WEBHOOK_SECRET` di `backend/.env` (default: `dejavu-qris-secret-2026`).
6. Tekan **Simpan Konfigurasi**, lalu tekan **Test Webhook** untuk memastikan koneksi ke backend berhasil (`HTTP 200`).
