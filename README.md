# FINTRACK Web

Manage Money, Live Better. Versi web (HTML, CSS, JavaScript murni) dari aplikasi FINTRACK.
Tanpa framework, tanpa proses build, tanpa server backend.

## Menjalankan

- **Paling cepat:** ekstrak zip, lalu buka `index.html` di browser.
- **Mode app (bisa di-install dan offline):** harus diakses lewat `https://` atau `localhost`.
  - Lokal: `python -m http.server 8000`, lalu buka `http://localhost:8000`.
  - Online: unggah seluruh isi folder ini ke GitHub Pages, Netlify, atau hosting statis lain.

Pasang di HP: Android (Chrome) menu ⋮ > *Install app* / *Tambahkan ke layar utama*.
iPhone (Safari) tombol Bagikan > *Add to Home Screen*.

## Halaman pencatatan

Seperti sheet di Excel, diatur di **Pengaturan > Halaman pencatatan**: ketuk nama untuk pindah, ikon pensil untuk
ganti nama atau hapus, dan **Tambah halaman** untuk membuat baru. Jika halaman lebih dari satu, namanya tampil di kartu saldo.

- Terpisah per halaman: transaksi, saldo awal, kategori, mata uang, laporan, dan ekspor.
- Berlaku untuk semua halaman: nama pengguna, tema, huruf.
- Backup menyimpan semua halaman. Restore backup semua halaman **mengganti** seluruh data;
  restore backup dari app lama **menambah** satu halaman baru. File backup baru tidak bisa dibaca app lama.

## Struktur

```
index.html              kerangka halaman
manifest.webmanifest    identitas app (ikon, nama)
sw.js                   cache offline
css/style.css           seluruh tampilan
js/core.js              data, hitungan, komponen, grafik, backup, ekspor
js/pages.js             semua halaman
js/app.js               navigasi dan tema
js/jspdf*.js            library PDF (MIT, lihat LICENSE-vendor.txt)
assets/                 ikon dan font
```

Tiap bagian di dalam file diberi penanda `/* ===== nama ===== */` agar mudah dicari.

## Data

- Disimpan di `localStorage` browser, hanya di perangkat Anda. Menghapus data situs akan menghapus catatan,
  jadi lakukan **Backup data (JSON)** secara berkala.
- Membuka lewat file langsung dan lewat alamat web dianggap tempat penyimpanan yang berbeda.
- **Pindah dari app lama:** di app lama pilih *Backup data (JSON)*, lalu di versi web pilih *Restore data*.

## Mengubah kode

Setelah mengubah file, naikkan `VERSION` di `sw.js` supaya pengguna yang sudah meng-install mendapat versi baru.
Menambah file baru berarti menambahkannya juga ke `index.html` dan daftar `FILES` di `sw.js`.

## Perbedaan dari app lama

- File ekspor dan backup masuk ke folder unduhan browser.
- Pemilih tanggal memakai pemilih bawaan browser.
- PDF hanya mendukung huruf Latin: emoji/aksara lain di catatan menjadi `?`, dan simbol mata uang
  seperti ₩ ฿ ₹ ditulis sebagai kode (KRW, THB, INR).
