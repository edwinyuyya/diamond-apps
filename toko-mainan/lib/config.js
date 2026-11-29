// ════════════════════════════════════════════════════════════
//  PENGATURAN TOKO — ubah semua data toko kamu di file ini
// ════════════════════════════════════════════════════════════

export const STORE = {
  name: 'Toyzone',
  slogan: 'YOUR HAPPINESS WORLD',
  // Logo asli: isi link Google Drive atau /logo.png (taruh file di folder public)
  logoImage: '/logo.png',
  tagline: 'Toko Blind Box, Rolife & Mainan Koleksi',
  // Nomor WhatsApp admin, format internasional TANPA "+" / "0" di depan
  whatsapp: '6282122023000', // 0821 220 23000
  email: 'halo@toyzone.id',
  address: 'Jakarta, Indonesia',
  instagram: 'https://instagram.com/toyzone888',
  tiktok: 'https://tiktok.com/@toyzone.id',
};

// Rekening tujuan transfer manual
export const BANKS = [
  { bank: 'BCA', number: '0159888055', holder: 'Arianita Dewi' },
];

// Ongkos kirim flat & gratis ongkir di atas nominal tertentu
export const SHIPPING = {
  flat: 25000,
  freeAbove: 1000000,
};

// Batas waktu pembayaran (jam) sebelum pesanan dianggap batal
export const PAYMENT_DEADLINE_HOURS = 24;

// Teks bar pengumuman di paling atas: [Bahasa Indonesia, English] (link opsional)
export const ANNOUNCEMENTS = [
  { text: ['Wujudkan Imajinasimu -', 'Bring Your Imagination to Life -'], link: ['BELANJA SEKARANG', 'SHOP NOW'], href: '/produk' },
  { text: ['GRATIS ONGKIR untuk belanja di atas Rp1.000.000', 'FREE SHIPPING on orders over Rp1,000,000'], link: ['LIHAT PRODUK', 'VIEW PRODUCTS'], href: '/produk' },
  { text: ['100% produk original & bergaransi -', '100% original & guaranteed products -'], link: ['CARA BELANJA', 'HOW TO SHOP'], href: '/cara-belanja' },
];

// Tema tampilan toko: 'normal' atau 'natal'. Bisa diganti owner di /admin/pengaturan;
// nilai ini hanya dipakai kalau owner belum pernah memilih.
export const DEFAULT_THEME = 'natal';
export const THEMES = ['normal', 'natal'];

// Pengumuman bar atas saat tema Natal: [Bahasa Indonesia, English]
export const ANNOUNCEMENTS_NATAL = [
  { text: ['🎄 Selamat Natal! Temukan kado terbaik untuk orang tersayang -', '🎄 Merry Christmas! Find the best gifts for your loved ones -'], link: ['BELANJA KADO', 'SHOP GIFTS'], href: '/produk' },
  { text: ['🎁 GRATIS ONGKIR untuk belanja di atas Rp1.000.000', '🎁 FREE SHIPPING on orders over Rp1,000,000'], link: ['LIHAT PRODUK', 'VIEW PRODUCTS'], href: '/produk' },
  { text: ['⭐ Kado Natal 100% original, dikemas aman -', '⭐ 100% original Christmas gifts, safely packed -'], link: ['CARA BELANJA', 'HOW TO SHOP'], href: '/cara-belanja' },
];
