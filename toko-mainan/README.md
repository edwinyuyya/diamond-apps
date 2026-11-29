# Toyzone — Your Happiness World

Toko online action figure & mainan. Developed by **Nexora** (08131888116).

Website toko action figure & mainan (Next.js 14). Pembayaran **transfer manual + konfirmasi WhatsApp**.

## Alur belanja
1. Pembeli pilih produk → keranjang (side cart) → **Checkout**
2. Isi nama, **no. WhatsApp/HP**, **alamat lengkap**, kota, provinsi, kode pos
3. Halaman **Pembayaran**: nomor pesanan, total + **kode unik 3 digit**, daftar rekening (tombol salin), hitung mundur 24 jam
4. Tombol **"Kirim Bukti Transfer ke WhatsApp"**: membuka chat WA admin dengan detail pesanan & alamat sudah terisi; pembeli tinggal lampirkan foto bukti transfer

## Data produk dari Google Sheet
Produk diisi di Google Sheet **"Toyzone — Data Produk"** (satu baris = satu produk, foto di folder Drive).
Sinkronkan ke website:
```bash
python3 scripts/sync_products.py --sheet <ID atau link sheet>
```
Sheet harus dibagikan "Siapa saja yang memiliki link: Pelihat". Alternatif: download sheet sebagai CSV lalu
`python3 scripts/sync_products.py --csv produk.csv`. Hasilnya `lib/products-data.json` + foto WebP di
`public/produk/<slug>/`. Banner dibuat ulang dengan `python3 scripts/make_banners.py`.

## Yang perlu kamu ubah
| File | Isi |
|---|---|
| `lib/config.js` | Nama toko, logo, **nomor WhatsApp admin**, **rekening bank**, ongkir, teks pengumuman |
| Google Sheet "Toyzone — Data Produk" | Daftar produk, harga, stok, kategori, foto (lalu jalankan sync) |
| `public/produk/` | Foto produk dari Google Drive (dikompres ke .webp), lalu isi `images: ['/produk/<slug>/01.webp']` di products.js. Bisa juga langsung paste link share Google Drive. |
| `components/home/HeroSlider.jsx` | Teks/gambar banner beranda |

## Tema toko (Normal / Natal)
- Ganti di **/admin → Pengaturan → Tema tampilan toko**. Berlaku langsung untuk semua pengunjung.
- **Desain normal tidak dihapus.** Semua gaya Natal hanya aktif di `html[data-theme=natal]` (bagian akhir `app/globals.css`),
  banner Natal memakai file terpisah `public/banner/*-natal-*.webp`. Pilih **Normal** untuk kembali ke desain semula.
- Banner bawaan di slide ikut tema otomatis; banner unggahan owner tidak diubah.
- **Titik pemulihan (backup) desain sebelum Natal:** commit `99ef1b8` di branch ini
  (`git checkout 99ef1b8 -- toko-mainan` mengembalikan seluruh kode ke versi itu bila diperlukan).
- Banner Natal dibuat ulang dengan `python3 scripts/make_banners_natal.py`.

## Slide banner beranda
Diatur di **/admin → Slide Banner**: ganti gambar, link tujuan, urutan, tampil/sembunyi, tambah/hapus (maks 10).
Ukuran gambar: komputer 1920×640 px, HP 1080×1080 px (opsional), plus versi Inggris (opsional).
Tombol "Kembalikan bawaan" memakai lagi banner di `public/banner/`.

## Dua bahasa (Indonesia / English)
- Pengunjung memilih bahasa lewat tombol **ID | EN** di bar atas (HP: di sebelah logo & di menu). Pilihan disimpan di cookie `lang`.
- Semua teks website ada di `lib/i18n.js` (kolom kiri Indonesia, kanan Inggris). Teks pengumuman di `lib/config.js`.
- Nama/deskripsi/spesifikasi produk versi Inggris diisi di **/admin → Ubah Produk → Versi Bahasa Inggris** (opsional, kalau kosong dipakai teks Indonesia).
- Banner versi Inggris: file `public/banner/*-en.webp`, dibuat ulang dengan `python3 scripts/make_banners.py`.
- Halaman admin tetap Bahasa Indonesia.

## Jalankan lokal
```bash
npm install
npm run dev
```

## Deploy ke Vercel
Import repo ini → **Root Directory: `toko-mainan`** → Deploy.

## (Opsional) Simpan pesanan ke database
Tanpa database pun pesanan tetap jalan (detail masuk ke WhatsApp admin). Kalau mau tercatat:
1. Jalankan `schema.sql` di Supabase SQL Editor
2. Isi env `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` di Vercel
3. Pesanan bisa dilihat di Supabase → Table Editor → `orders`
