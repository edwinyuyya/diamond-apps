"""
Banner & promo tile edisi NATAL (dipakai saat tema toko = Natal di /admin/pengaturan).

    python3 scripts/make_banners_natal.py

Hasil: public/banner/hero-natal-*.webp, promo-natal-*.webp (+ versi -en).
Memakai fungsi gambar dari make_banners.py, ditambah salju, lampu Natal & bukit salju.
"""
import math
import os
import random
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageOps

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make_banners import (FT1, FT2, PUB, RL, background, cluster, font, hexrgb,  # noqa: E402
                          mystery_boxes, pill, save, text)

RED, GREEN, GOLD = '#c8102e', '#0d5a32', '#ffcc33'

HERO = [
    dict(name='fat-tiger-dragon', kicker='KADO NATAL SERU', title=['Fat Tiger', 'Dragon & Tiger'],
         sub='Kejutan blind box untuk Natal, 8 desain + 1 hidden', cta='Lihat Sekarang',
         bg=('#a3001a', '#e0283c'), fg='#ffffff', accent=GOLD, cta_fg=RED,
         photos=[f'{FT1}/01.webp', f'{FT1}/04.webp', f'{FT1}/03.webp'],
         en=dict(kicker='FUN CHRISTMAS GIFTS', sub='A blind box surprise for Christmas, 8 designs + 1 hidden', cta='Shop Now')),
    dict(name='food-party', kicker='HIASAN TAS NATAL', title=['Tiger Food', 'Party'],
         sub='Hadiah kecil yang bikin senang', cta='Lihat Koleksi',
         bg=('#0a4a29', '#1b7f46'), fg='#ffffff', accent=GOLD, cta_fg=GREEN,
         photos=[f'{FT2}/03.webp', f'{FT2}/01.webp', f'{FT2}/04.webp'],
         en=dict(kicker='CHRISTMAS BAG CHARMS', sub='Little gifts that bring joy', cta='See Collection')),
    dict(name='rolife-bubble-tea', kicker='PROYEK LIBURAN', title=['Rakit Kedai', 'Bubble Tea Mini'],
         sub='Seru dirakit bareng keluarga saat libur Natal', cta='Lihat Produk',
         bg=('#0f2747', '#24548c'), fg='#ffffff', accent=GOLD, cta_fg='#0f2747',
         photos=[f'{RL}/01.webp'],
         en=dict(kicker='HOLIDAY PROJECT', title=['Build a Mini', 'Bubble Tea Shop'], sub='Fun to build with family this Christmas', cta='View Product')),
    dict(name='gratis-ongkir', kicker='PROMO NATAL', title=['Belanja Rp1 Juta', 'Gratis Ongkir'],
         sub='Kirim kado Natal ke seluruh Indonesia', cta='Mulai Belanja',
         bg=('#f0a81c', '#ffd65a'), fg='#8e0b1e', accent=GREEN, cta_fg=RED,
         photos=[f'{FT2}/01.webp', f'{RL}/01.webp', f'{FT1}/01.webp'],
         en=dict(kicker='CHRISTMAS PROMO', title=['Spend Rp1 Million', 'Ship for Free'], sub='Send Christmas gifts all over Indonesia', cta='Start Shopping')),
]

PROMO = [
    dict(name='fat-tiger-dragon', small='Kado Natal', big=['Fat Tiger', 'Dragon & Tiger'], body='Blind box 8 desain + 1 hidden',
         bg=RED, photo=f'{FT1}/02.webp', en=dict(small='Christmas Gift', body='Blind box, 8 designs + 1 hidden')),
    dict(name='food-party', small='Hiasan Tas Natal', big=['Tiger Food Party', 'plush charm'], body='6 desain lucu untuk tas & kunci',
         bg=GREEN, photo=f'{FT2}/01.webp', focus=0.08, en=dict(small='Christmas Bag Charm', body='6 cute designs for bags & keys')),
    dict(name='rolife', small='Proyek Libur Natal', big=['Rolife Double Joy', 'Bubble Tea'], body='Rakit kedai mini bareng keluarga',
         bg=RED, photo=f'{RL}/01.webp', en=dict(small='Christmas Holiday Project', body='Build a mini shop with family')),
    dict(name='segera-hadir', small='Segera Hadir', big=['Doraemon, Sinchan', '& Emma'], body='Blind box karakter favorit',
         bg=GREEN, photo=None, en=dict(small='Coming Soon', body='Favourite character blind boxes')),
]


# ── hiasan ──────────────────────────────────────────────────────────────
def snowflake(d, cx, cy, r, alpha=170, w=3):
    col = (255, 255, 255, alpha)
    for k in range(6):
        a = math.pi / 3 * k
        x2, y2 = cx + r * math.cos(a), cy + r * math.sin(a)
        d.line([(cx, cy), (x2, y2)], fill=col, width=w)
        for t in (0.55,):
            bx, by = cx + r * t * math.cos(a), cy + r * t * math.sin(a)
            for s in (-1, 1):
                b = a + s * math.pi / 4
                d.line([(bx, by), (bx + r * 0.32 * math.cos(b), by + r * 0.32 * math.sin(b))], fill=col, width=w)


def snow(im, n, seed, flakes=10, avoid=None):
    """Butiran salju + beberapa kepingan salju besar."""
    rnd = random.Random(seed)
    w, h = im.size
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for _ in range(n):
        x, y, r = rnd.uniform(0, w), rnd.uniform(0, h), rnd.choice([2, 3, 3, 4, 5, 6])
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, rnd.randint(70, 190)))
    for _ in range(flakes):
        x, y = rnd.uniform(0, w), rnd.uniform(0, h)
        if avoid and avoid[0] < x < avoid[2] and avoid[1] < y < avoid[3]:
            continue
        snowflake(d, x, y, rnd.uniform(14, 30), alpha=rnd.randint(90, 160), w=3)
    im.alpha_composite(layer)


def snow_ground(im, height, seed=1):
    w, h = im.size
    rnd = random.Random(seed)
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for k, (shade, off) in enumerate([((214, 230, 245, 255), 0), ((255, 255, 255, 255), height * 0.35)]):
        ph, amp, per = rnd.uniform(0, 6), height * 0.22, rnd.uniform(380, 620)
        pts = [(x, h - height + off + amp * math.sin(x / per * 2 * math.pi + ph)) for x in range(0, w + 20, 20)]
        d.polygon(pts + [(w, h), (0, h)], fill=shade)
    im.alpha_composite(layer)


def lights(im, y0=0, sag=46, span=320, seed=3, r=11):
    """Untaian lampu Natal di sepanjang tepi atas."""
    w, _ = im.size
    rnd = random.Random(seed)
    wire = Image.new('RGBA', im.size, (0, 0, 0, 0))
    glow = Image.new('RGBA', im.size, (0, 0, 0, 0))
    bulbs = Image.new('RGBA', im.size, (0, 0, 0, 0))
    dw, dg, db = ImageDraw.Draw(wire), ImageDraw.Draw(glow), ImageDraw.Draw(bulbs)
    cols = ['#ff3b3b', '#ffd34d', '#3ad16a', '#4aa8ff', '#ff8ad8']
    x = -span * 0.3
    i = 0
    while x < w + span:
        pts = [(x + span * t / 20, y0 + 6 + sag * math.sin(math.pi * t / 20)) for t in range(21)]
        dw.line(pts, fill=(25, 45, 30, 255), width=4)
        for t in (4, 8, 12, 16):
            bx, by = pts[t]
            c = hexrgb(cols[i % len(cols)])
            i += 1
            dg.ellipse([bx - r * 2.6, by + r * 0.4 - r * 2.6, bx + r * 2.6, by + r * 0.4 + r * 2.6], fill=c + (120,))
            db.rectangle([bx - r * 0.45, by - 3, bx + r * 0.45, by + r * 0.35], fill=(60, 70, 60, 255))
            db.ellipse([bx - r * 0.75, by + r * 0.1, bx + r * 0.75, by + r * 2.1], fill=c + (255,))
            db.ellipse([bx - r * 0.35, by + r * 0.4, bx - r * 0.05, by + r * 0.9], fill=(255, 255, 255, 170))
        x += span
    im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(r * 1.1)))
    im.alpha_composite(wire)
    im.alpha_composite(bulbs)


def bauble(im, cx, cy, r, col):
    """Bola hiasan Natal."""
    d = ImageDraw.Draw(im)
    d.line([(cx, cy - r - 60), (cx, cy - r)], fill=(255, 220, 150, 255), width=3)
    d.rectangle([cx - r * 0.3, cy - r - 8, cx + r * 0.3, cy - r + 6], fill='#e0b13a')
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
    d.ellipse([cx - r * 0.55, cy - r * 0.6, cx - r * 0.15, cy - r * 0.2], fill=(255, 255, 255, 150))
    d.arc([cx - r, cy - r * 0.35, cx + r, cy + r * 0.35], 0, 180, fill=(255, 255, 255, 120), width=4)


# ── banner ──────────────────────────────────────────────────────────────
def hero_desktop(c):
    W, H = 1920, 640
    im = background(W, H, *c['bg'], dots=False)
    snow(im, 260, seed=len(c['name']), flakes=14, avoid=(80, 90, 980, 560))
    snow_ground(im, 90, seed=2)
    cluster(im, c['photos'], 1430, 330, 410)
    lights(im, y0=-4, sag=40, span=360, seed=5)
    bauble(im, 1840, 150, 34, RED if c['bg'][0] != '#a3001a' else '#ffcc33')
    d = ImageDraw.Draw(im)
    x = 130
    text(d, (x, 128), c['kicker'], font('Outfit-800.ttf', 30), c['accent'], shadow=False)
    ft = font('Fredoka-700.ttf', 100)
    for i, line in enumerate(c['title']):
        text(d, (x, 170 + i * 108), line, ft, c['fg'])
    text(d, (x, 405), c['sub'], font('Outfit-500.ttf', 34), c['fg'], shadow=False)
    pill(d, (x, 470), c['cta'] + '  ›', font('Outfit-800.ttf', 32), '#ffffff', c['cta_fg'])
    return im


def hero_mobile(c):
    W = H = 1080
    im = background(W, H, *c['bg'], dots=False)
    snow(im, 200, seed=len(c['name']) + 7, flakes=10, avoid=(80, 60, 1000, 400))
    snow_ground(im, 120, seed=4)
    cluster(im, c['photos'], W / 2, 740, 400)
    lights(im, y0=-4, sag=34, span=300, seed=6, r=10)
    d = ImageDraw.Draw(im)
    text(d, (W / 2, 92), c['kicker'], font('Outfit-800.ttf', 34), c['accent'], anchor='ma', shadow=False)
    ft = font('Fredoka-700.ttf', 88)
    for i, line in enumerate(c['title']):
        text(d, (W / 2, 140 + i * 96), line, ft, c['fg'], anchor='ma')
    text(d, (W / 2, 342), c['sub'], font('Outfit-500.ttf', 32), c['fg'], anchor='ma', shadow=False)
    return im


def promo(c):
    W, H = 1200, 500
    art_w = 640
    im = Image.new('RGBA', (W, H), hexrgb(c['bg']) + (255,))
    if c['photo']:
        art = ImageOps.fit(ImageOps.exif_transpose(Image.open(PUB + c['photo'])).convert('RGBA'), (art_w, H),
                           Image.LANCZOS, centering=(0.5, c.get('focus', 0.45)))
    else:
        art = background(art_w, H, '#b3122b', '#7d0a1c', dots=False)
        snow(art, 90, seed=11, flakes=6)
        mystery_boxes(art, art_w / 2, H / 2 + 10)
    im.alpha_composite(art, (0, 0))
    panel = background(W - art_w, H, '#0b3d24' if c['bg'] == GREEN else '#7d0a1c', '#06261a' if c['bg'] == GREEN else '#4a0612', dots=False)
    snow(panel, 70, seed=len(c['name']), flakes=4, avoid=(0, 50, 420, 420))
    im.alpha_composite(panel, (art_w, 0))
    lights(im, y0=-4, sag=22, span=230, seed=9, r=8)
    d = ImageDraw.Draw(im)
    d.line([(art_w, 0), (art_w, H)], fill=GOLD, width=8)
    x = art_w + 44
    text(d, (x, 88), c['small'], font('Fredoka-700.ttf', 34), GOLD, shadow=False)
    fb = font('Outfit-800.ttf', 44)
    for i, line in enumerate(c['big']):
        text(d, (x, 142 + i * 54), line, fb, '#ffffff', shadow=False)
    text(d, (x, 270), c['body'], font('Outfit-500.ttf', 27), '#f1e6e6', shadow=False)
    pill(d, (x, 336), c.get('shop', 'Belanja') + '  ›', font('Outfit-800.ttf', 28), '#ffffff', RED if c['bg'] == GREEN else GREEN)
    return im


if __name__ == '__main__':
    for c in HERO:
        e = {**c, **c.get('en', {})}
        save(hero_desktop(c), f"hero-natal-{c['name']}.webp")
        save(hero_mobile(c), f"hero-natal-{c['name']}-m.webp")
        save(hero_desktop(e), f"hero-natal-{c['name']}-en.webp")
        save(hero_mobile(e), f"hero-natal-{c['name']}-m-en.webp")
    for c in PROMO:
        save(promo(c), f"promo-natal-{c['name']}.webp")
        save(promo({**c, **c.get('en', {}), 'shop': 'Shop'}), f"promo-natal-{c['name']}-en.webp")
