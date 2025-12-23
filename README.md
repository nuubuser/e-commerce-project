# Proyek E-Commerce Sederhana

Proyek e-commerce dengan fitur lengkap yang dapat dijalankan di localhost maupun hosting gratis.

## Fitur Utama

### Untuk Pengguna:
- Registrasi dan login user
- Melihat produk dengan kategori
- Menambahkan produk ke keranjang dan wishlist
- Checkout dengan berbagai metode pembayaran
- Upload bukti pembayaran
- Melacak status pesanan
- Riwayat pemesanan

### Untuk Admin:
- Login admin terpisah
- Upload dan kelola produk (nama, harga, stok, gambar)
- Kelola metode pembayaran (QRIS, transfer bank)
- Konfirmasi pembayaran manual
- Update status pesanan
- Upload informasi tracking pengiriman
- Lihat laporan penjualan

## Teknologi yang Digunakan

- **Frontend:** HTML5, CSS3, JavaScript (Vanilla)
- **Backend:** Firebase (Firestore, Authentication, Storage)
- **Hosting:** Dapat dihosting di Firebase Hosting, Vercel, Netlify, atau GitHub Pages

## Cara Menjalankan di Localhost

### 1. Setup Firebase
1. Buat project baru di [Firebase Console](https://console.firebase.google.com)
2. Tambahkan web app ke project Anda
3. Dapatkan konfigurasi Firebase (apiKey, authDomain, dll)
4. Aktifkan Authentication (Email/Password)
5. Aktifkan Firestore Database
6. Aktifkan Storage

### 2. Setup Project
1. Clone/download project ini
2. Buka file `js/firebase-config.js`
3. Ganti dengan konfigurasi Firebase Anda

### 3. Jalankan di Localhost
1. Install live server extension di VS Code
2. Klik kanan pada `index.html` → "Open with Live Server"
3. Atau gunakan Python:
   ```bash
   python -m http.server 8000   