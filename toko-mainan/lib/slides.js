// Slide banner beranda (server). Disimpan di Netlify Blobs "slides", diatur lewat /admin/slide.
// Kalau belum pernah disimpan dari admin, memakai banner bawaan di /public/banner/.
import 'server-only';
import { getJSON, setJSON } from './blobs';

const STORE = 'toyzone';
const KEY = 'slides';

const B = (n, theme) => {
  const f = theme === 'natal' ? `hero-natal-${n}` : `hero-${n}`;
  return { image: `/banner/${f}.webp`, imageMobile: `/banner/${f}-m.webp`, imageEn: `/banner/${f}-en.webp`, imageMobileEn: `/banner/${f}-m-en.webp` };
};
// Banner bawaan; saat tema Natal memakai edisi Natal (scripts/make_banners_natal.py)
export const defaultSlides = (theme) => [
  { id: 's1', title: 'Fat Tiger Blind Box Dragon & Tiger', titleEn: 'Fat Tiger Blind Box Dragon & Tiger', href: '/produk/fat-tiger-dragon-soaring-tiger-leaping', visible: true, ...B('fat-tiger-dragon', theme) },
  { id: 's2', title: 'Fat Tiger Food Party gantungan tas', titleEn: 'Fat Tiger Food Party bag charm', href: '/produk/fat-tiger-food-party-plush-pendant', visible: true, ...B('food-party', theme) },
  { id: 's3', title: 'Rolife Super Creator Bubble Tea', titleEn: 'Rolife Super Creator Bubble Tea', href: '/produk/rolife-super-creator-double-joy-bubble-tea', visible: true, ...B('rolife-bubble-tea', theme) },
  { id: 's4', title: 'Gratis ongkir belanja Rp1 juta', titleEn: 'Free shipping on orders over Rp1 million', href: '/produk', visible: true, ...B('gratis-ongkir', theme) },
];

let mem = { at: 0, slides: null };
const TTL = 15000;

// Semua slide (termasuk yang disembunyikan), untuk admin. null dari Blobs = owner belum pernah menyimpan → bawaan.
async function getStored({ fresh = false } = {}) {
  if (!fresh && mem.at && Date.now() - mem.at < TTL) return mem.slides;
  const data = await getJSON(STORE, KEY);
  if (data === undefined) return mem.slides; // gagal baca: jangan di-cache
  mem = { at: Date.now(), slides: data?.slides || null };
  return mem.slides;
}

// Banner bawaan ikut tema (hero-x ↔ hero-natal-x); gambar unggahan owner tidak diubah
const themed = (src, theme) => {
  const m = /^\/banner\/hero-(?:natal-)?([\w-]+\.webp)$/.exec(src || '');
  return m ? `/banner/hero-${theme === 'natal' ? 'natal-' : ''}${m[1]}` : src;
};
const IMGS = ['image', 'imageMobile', 'imageEn', 'imageMobileEn'];

export async function getSlides(theme, opts) {
  const stored = await getStored(opts);
  if (!stored) return defaultSlides(theme);
  return stored.map((s) => ({ ...s, ...Object.fromEntries(IMGS.map((k) => [k, themed(s[k], theme)])) }));
}

export const getVisibleSlides = async (theme) => (await getSlides(theme)).filter((s) => s.visible !== false && s.image);

export async function saveSlides(slides) {
  await setJSON(STORE, KEY, { updatedAt: new Date().toISOString(), slides });
  mem = { at: Date.now(), slides };
}
