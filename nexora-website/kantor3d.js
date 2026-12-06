// Kantor virtual Nexora versi 3D (three.js). Denah sama dengan versi SVG:
// koordinat SVG (1200 x 760) diubah ke dunia 3D: x = (sx-600)/50, z = (sy-380)/50.
import * as THREE from 'three';

export function kantor3D(host, labelsHost) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const X = (sx) => (sx - 600) / 50, Z = (sy) => (sy - 380) / 50;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 200);

  // cahaya
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d2f0, 1.15));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-10, 22, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 12, bottom: -12, near: 1, far: 60 });
  sun.shadow.bias = -0.0006;
  scene.add(sun);

  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0, ...o });
  const box = (w, h, d, mat, x, y, z, parent = scene, shadow = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  };
  const cyl = (rt, rb, h, mat, x, y, z, seg = 24, parent = scene) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  const sph = (r, mat, x, y, z, parent = scene) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat);
    m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
  };

  // ---------- ruangan ----------
  const ROOMS = [
    ['Ruang Direktur', 20, 20, 280, 230, 0xf1ecff], ['Ruang Meeting', 300, 20, 320, 230, 0xeaf3ff],
    ['Divisi Keuangan', 620, 20, 280, 230, 0xe9f8ef], ['Divisi HRD', 900, 20, 280, 230, 0xfff3e2],
    ['Customer Relation', 20, 250, 400, 230, 0xe6f8f5], ['Divisi Marketing', 420, 250, 380, 230, 0xffecf4],
    ['Divisi Operasional', 800, 250, 380, 230, 0xeef1f7], ['Ruang Santai', 20, 480, 540, 260, 0xfff6df],
    ['Pantry', 560, 480, 220, 260, 0xf4ede3], ['Mushola', 780, 480, 400, 260, 0xe8f6ea],
  ];
  const labels = [];
  const addLabel = (html, cls, pos, opts = {}) => {
    const el = document.createElement('div');
    el.className = 'k3-lab ' + cls; el.innerHTML = html; labelsHost.appendChild(el);
    labels.push({ el, pos, ...opts }); return el;
  };
  // alas dasar
  box(25, 0.3, 16.2, M(0xd9d2ee), 0, -0.2, 0, scene, false);
  ROOMS.forEach(([nm, x, y, w, h, c]) => {
    const f = box(w / 50 - 0.02, 0.06, h / 50 - 0.02, M(c, { roughness: 0.9 }), X(x + w / 2), 0, Z(y + h / 2), scene, false);
    f.castShadow = false;
    addLabel(nm, 'room', new THREE.Vector3(X(x) + 0.25, 0.05, Z(y) + 0.35));
  });
  // dinding rendah (gaya rumah boneka) dengan celah pintu
  const WALLS = [[20,20,1180,20],[20,740,1180,740],[20,20,20,740],[1180,20,1180,740],
    [300,20,300,110],[300,170,300,250],[620,20,620,110],[620,170,620,250],[900,20,900,110],[900,170,900,250],
    [20,250,130,250],[190,250,430,250],[490,250,760,250],[820,250,1050,250],[1110,250,1180,250],
    [420,250,420,330],[420,400,420,480],[800,250,800,330],[800,400,800,480],
    [20,480,240,480],[300,480,620,480],[680,480,900,480],[960,480,1180,480],
    [560,480,560,580],[560,650,560,740],[780,480,780,580],[780,650,780,740]];
  const wallMat = M(0xffffff, { roughness: 0.6 }), capMat = M(0x2e2a4a);
  const outer = (x1, y1, x2, y2) => (y1 === 20 && y2 === 20) || (x1 === 20 && x2 === 20);
  WALLS.forEach(([x1, y1, x2, y2]) => {
    const tall = outer(x1, y1, x2, y2) ? 1.6 : 0.9; // dinding belakang lebih tinggi
    const len = Math.hypot(x2 - x1, y2 - y1) / 50 + 0.15, horiz = y1 === y2;
    const cx = X((x1 + x2) / 2), cz = Z((y1 + y2) / 2);
    box(horiz ? len : 0.15, tall, horiz ? 0.15 : len, wallMat, cx, tall / 2, cz);
    box(horiz ? len : 0.17, 0.05, horiz ? 0.17 : len, capMat, cx, tall + 0.025, cz, scene, false);
  });

  // ---------- perabot & orang ----------
  const deskMat = M(0xe2cfb2), legMat = M(0xbfa47e), monMat = M(0x1f2937);
  const screens = [];
  function desk(sx, sy, w = 110, d = 46, flip = false) {
    const g = new THREE.Group(); g.position.set(X(sx + w / 2), 0, Z(sy + d / 2)); scene.add(g);
    box(w / 50, 0.07, d / 50, deskMat, 0, 0.75, 0, g);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(0.06, 0.72, 0.06, legMat, a * (w / 100 - 0.08), 0.36, b * (d / 100 - 0.08), g));
    const sg = flip ? -1 : 1;
    box(0.9, 0.5, 0.05, monMat, 0, 1.1, sg * (-d / 100 + 0.15), g);
    box(0.06, 0.25, 0.06, monMat, 0, 0.88, sg * (-d / 100 + 0.17), g);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.42), new THREE.MeshBasicMaterial({ color: 0x60a5fa }));
    scr.position.set(0, 1.1, sg * (-d / 100 + 0.18)); if (flip) scr.rotation.y = Math.PI; g.add(scr); screens.push(scr);
    box(0.36, 0.02, 0.14, M(0xf8fafc), 0, 0.8, sg * 0.1, g, false);
    return g;
  }
  const skin = M(0xf2c9a0), people = [];
  function person(x, z, shirt, { hijab, hair = 0x3b2a20, sit = true, face = 0 } = {}) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = face; scene.add(g);
    // kursi
    if (sit) { cyl(0.32, 0.32, 0.08, M(0x94a3b8), 0, 0.48, 0, 20, g); box(0.6, 0.55, 0.08, M(0x94a3b8), 0, 0.78, 0.3, g); cyl(0.04, 0.04, 0.44, M(0x64748b), 0, 0.24, 0, 8, g); }
    const body = new THREE.Group(); body.position.y = sit ? 0.52 : 0; g.add(body);
    if (!sit) { cyl(0.11, 0.11, 0.8, M(0x334155), -0.12, 0.4, 0, 10, body); cyl(0.11, 0.11, 0.8, M(0x334155), 0.12, 0.4, 0, 10, body); }
    const torso = cyl(0.26, 0.32, 0.7, M(shirt), 0, (sit ? 0 : 0.8) + 0.38, 0, 20, body);
    const head = new THREE.Group(); head.position.y = (sit ? 0 : 0.8) + 0.95; body.add(head);
    if (hijab) { sph(0.25, M(hijab), 0, 0, 0.02, head); sph(0.19, skin, 0, 0.01, -0.08, head); }
    else { sph(0.21, skin, 0, 0, 0, head); const h = sph(0.22, M(hair), 0, 0.06, 0.04, head); h.scale.set(1, 0.75, 1); }
    // lengan ke depan (mengetik)
    const armL = cyl(0.07, 0.07, 0.5, M(shirt), -0.3, (sit ? 0 : 0.8) + 0.45, -0.18, 10, body); armL.rotation.x = 1.2;
    const armR = cyl(0.07, 0.07, 0.5, M(shirt), 0.3, (sit ? 0 : 0.8) + 0.45, -0.18, 10, body); armR.rotation.x = 1.2;
    const p = { g, body, head, armL, armR, t: Math.random() * 6, sit }; people.push(p); return p;
  }
  const SH = { dir: 0x7c3aed, meet: 0x2563eb, keu: 0x059669, hrd: 0xd97706, cr: 0x0d9488, mkt: 0xdb2777, ops: 0x475569 };
  const bubbles = [];
  function staff(sx, sy, name, role, rid, msg, delay, opt = {}) {
    desk(sx, sy + 50, 110, 46, true);
    const p = person(X(sx + 55), Z(sy + 14), SH[rid], { ...opt, face: Math.PI });
    addLabel(`<b>${name}</b><span>${role}</span>`, 'tag', new THREE.Vector3(p.g.position.x, 0.05, Z(sy + 96) + 0.4));
    const b = addLabel(msg, 'bub', new THREE.Vector3(p.g.position.x, 2.2, p.g.position.z));
    bubbles.push({ el: b, delay });
    return p;
  }

  // Ruang Direktur
  desk(120, 52, 150, 52);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x7c3aed });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 10, 48), ringMat);
  ring.rotation.x = -Math.PI / 2; ring.position.set(X(195), 0.06, Z(130)); scene.add(ring);
  person(X(195), Z(130), 0xede9fe, { hijab: null, hair: 0xede9fe, sit: true }).body.visible = false; // kursi kosong
  addLabel('<b>Kursi Anda</b><span>Direktur · cukup bilang SETUJU</span>', 'tag you', new THREE.Vector3(X(195), 0.05, Z(130) + 0.9));
  const nara = staff(34, 112, 'Nara', 'Asisten Pribadi Owner', 'dir', 'Laporan pagi terkirim 06.30', 8, { hijab: 0x7c3aed });
  const plantPot = M(0xb45309), leaf = M(0x4ade80);
  const plant = (sx, sy) => { cyl(0.2, 0.16, 0.35, plantPot, X(sx), 0.18, Z(sy)); sph(0.32, leaf, X(sx), 0.62, Z(sy)); sph(0.22, M(0x22c55e), X(sx) + 0.15, 0.85, Z(sy) - 0.05); };
  plant(270, 225); plant(45, 40); plant(1150, 460); plant(395, 460);

  // Ruang Meeting
  const mt = cyl(1.8, 1.8, 0.08, deskMat, X(460), 0.75, Z(150), 40); mt.scale.z = 0.48;
  cyl(0.15, 0.2, 0.72, legMat, X(460), 0.36, Z(150), 12);
  [[-1.4, -0.75], [-0.5, -0.95], [0.5, -0.95], [1.4, -0.75], [-1.4, 0.75], [-0.5, 0.95], [0.5, 0.95], [1.4, 0.75]].forEach(([a, b]) => cyl(0.22, 0.22, 0.45, M(0xcbd5e1), X(460) + a, 0.22, Z(150) + b, 16));
  box(0.08, 1.4, 2.2, monMat, X(600), 1.1, Z(130));
  const slide = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 1.25), new THREE.MeshBasicMaterial({ color: 0xffffff })); slide.rotation.y = -Math.PI / 2; slide.position.set(X(600) - 0.05, 1.1, Z(130)); scene.add(slide);
  const bars = [];
  for (let i = 0; i < 5; i++) { const b = box(0.02, 0.3, 0.25, new THREE.MeshBasicMaterial({ color: i === 4 ? 0x0d9488 : 0x7c3aed }), X(600) - 0.07, 0.65, Z(130) - 0.75 + i * 0.37, scene, false); b.userData.h = 0.25 + i * 0.12; bars.push(b); }
  const arif = person(X(560), Z(185), SH.meet, { sit: false, hair: 0x1f2937, face: -Math.PI / 2 });
  addLabel('<b>Arif</b><span>Perencana Usaha</span>', 'tag', new THREE.Vector3(X(560), 0.05, Z(185) + 0.7));
  bubbles.push({ el: addLabel('Ide bulan ini: paket seragam sekolah', 'bub', new THREE.Vector3(X(560), 2.6, Z(185))), delay: 7 });

  // Keuangan, HRD
  staff(640, 82, 'Rina', 'Staf Keuangan', 'keu', 'DP Rp4,5 jt masuk ✓', 1, { hijab: 0xa78bfa });
  staff(770, 82, 'Bayu', 'Pembelian Bahan', 'keu', '3 pemasok kain dibandingkan', 4, { hair: 0x111827 });
  staff(920, 82, 'Wulan', 'Staf HRD', 'hrd', 'Upah borongan minggu ini siap', 7.5, { hijab: 0xf9a8d4 });
  box(1.9, 2.3, 0.06, M(0xffffff), X(1108), 1.3, Z(28));
  const hrdBars = [];
  for (let i = 0; i < 6; i++) { const b = box(1.0, 0.14, 0.03, new THREE.MeshBasicMaterial({ color: 0xfcd34d }), X(1095), 2.15 - i * 0.3, Z(28) + 0.05, scene, false); hrdBars.push(b); sph(0.07, new THREE.MeshBasicMaterial({ color: 0x22c55e }), X(1150), 2.15 - i * 0.3, Z(28) + 0.06); }

  // Customer Relation, Marketing, Operasional
  staff(40, 318, 'Sari', 'CS & Penjualan', 'cr', 'Halo Kak, 200 pcs bisa ✓', 0, { hijab: 0x5eead4 });
  staff(170, 318, 'Dimas', 'Pesan Susulan', 'cr', 'Pesan susulan H+3 terkirim', 3, { hair: 0x1f2937 });
  staff(300, 318, 'Putri', 'CS Malam', 'cr', 'Chat jam 23.47 dibalas', 6, { hair: 0x78350f });
  staff(440, 318, 'Raka', 'Konten & Desain', 'mkt', 'Poster jadi, tunggu SETUJU', 1.8, { hair: 0x111827 });
  staff(570, 318, 'Laras', 'Laporan Host Live', 'mkt', 'Omzet live tertinggi: Host B', 5, { hijab: 0xc4b5fd });
  const rl = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.07, 12, 40), new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
  rl.position.set(X(745), 1.7, Z(320)); scene.add(rl); cyl(0.03, 0.03, 1.3, monMat, X(745), 0.65, Z(320), 8);
  staff(820, 318, 'Joko', 'Jadwal Produksi', 'ops', 'Order #112 masuk jahit', 2.2, { hair: 0x1f2937 });
  box(4.1, 2.0, 0.06, M(0xffffff), X(1058), 1.2, Z(258));
  const cols = ['Potong', 'Jahit', 'Sablon', 'Kirim'];
  cols.forEach((c, i) => addLabel(c, 'mini', new THREE.Vector3(X(975 + i * 50), 2.05, Z(258) + 0.1)));
  const kanban = [];
  for (let k = 0; k < 3; k++) { const c = box(0.7, 0.34, 0.03, new THREE.MeshBasicMaterial({ color: 0xc4b5fd }), X(975), 1.65 - k * 0.45, Z(258) + 0.05, scene, false); c.userData.o = k * 2.3; kanban.push(c); }

  // Ruang Santai: billiard, TV + PS5, sofa
  const bx = X(160), bz = Z(595);
  box(4.0, 0.25, 2.2, M(0x7c2d12), bx, 0.75, bz); box(3.6, 0.04, 1.8, M(0x15803d), bx, 0.9, bz, scene, false);
  [[-1.8, -1], [1.8, -1], [-1.8, 1], [1.8, 1]].forEach(([a, b]) => box(0.2, 0.7, 0.2, M(0x7c2d12), bx + a, 0.35, bz + b));
  const cue = sph(0.08, M(0xffffff), bx, 0.98, bz);
  [[0.9, 0, 0xdc2626], [1.08, 0.1, 0xfacc15], [1.08, -0.1, 0x1d4ed8], [1.26, 0.2, 0x111827]].forEach(([a, b, c]) => sph(0.08, M(c), bx + a, 0.98, bz + b));
  const stick = cyl(0.025, 0.04, 2.4, M(0x92400e), bx - 1.3, 1.02, bz + 0.2, 8); stick.rotation.z = Math.PI / 2 - 0.08; stick.rotation.y = 0.2;
  box(3.4, 0.5, 0.5, M(0x334155), X(425), 0.25, Z(505)); // meja TV
  box(3.0, 1.6, 0.08, monMat, X(425), 1.95, Z(500));
  const tv = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.45), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); tv.position.set(X(425), 1.95, Z(500) + 0.05); scene.add(tv);
  box(0.22, 0.5, 0.4, M(0xf8fafc), X(480), 0.75, Z(505)); box(0.06, 0.52, 0.4, monMat, X(480), 0.75, Z(505));
  addLabel('PS5', 'mini', new THREE.Vector3(X(480), 1.15, Z(505)));
  const sofa = M(0xa78bfa);
  box(3.8, 0.5, 1.1, sofa, X(425), 0.3, Z(650)); box(3.8, 0.8, 0.3, M(0x8b5cf6), X(425), 0.6, Z(650) + 0.55); box(0.35, 0.7, 1.1, M(0x8b5cf6), X(425) - 1.9, 0.45, Z(650)); box(0.35, 0.7, 1.1, M(0x8b5cf6), X(425) + 1.9, 0.45, Z(650));
  const pad = box(0.45, 0.08, 0.22, M(0xe2e8f0), X(425), 0.62, Z(640));
  addLabel('Untuk tim manusia Anda. Staf AI tidak pernah istirahat 😉', 'note', new THREE.Vector3(X(330), 0.05, Z(705)));

  // Pantry
  box(3.4, 0.9, 0.7, M(0xe7e5e4), X(670), 0.45, Z(515)); box(3.5, 0.06, 0.75, M(0x78716c), X(670), 0.92, Z(515));
  box(0.5, 0.6, 0.45, M(0x334155), X(610), 1.25, Z(515));
  cyl(0.65, 0.65, 0.06, deskMat, X(670), 0.75, Z(620), 30); cyl(0.08, 0.15, 0.72, legMat, X(670), 0.36, Z(620), 10);
  [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([a, b]) => cyl(0.2, 0.2, 0.45, M(0xcbd5e1), X(670) + a, 0.22, Z(620) + b, 14));
  const steam = [];
  for (let i = 0; i < 6; i++) { const s = sph(0.07, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }), X(610), 1.6, Z(515)); s.castShadow = false; s.userData.o = i / 6; steam.push(s); }

  // Mushola
  const mat1 = M(0x16a34a, { roughness: 1 }), mat2 = M(0xbbf7d0);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
    const x = X(852 + c * 86), z = Z(578 + r * 92);
    box(1.25, 0.03, 1.5, mat1, x, 0.05, z, scene, false); box(0.9, 0.035, 0.1, mat2, x, 0.06, z - 0.55, scene, false);
  }
  box(0.25, 1.4, 3.6, M(0xa16207), X(1165), 0.7, Z(615));
  const lamp = sph(0.18, new THREE.MeshBasicMaterial({ color: 0xfde68a }), X(1100), 1.7, Z(505));
  addLabel('Arah kiblat →', 'mini', new THREE.Vector3(X(1060), 0.05, Z(725)));

  // Notifikasi WhatsApp terbang ke Kursi Anda
  const target = new THREE.Vector3(X(195), 1.2, Z(130));
  const sources = [new THREE.Vector3(X(95), 1.4, Z(400)), new THREE.Vector3(X(690), 1.4, Z(150)), new THREE.Vector3(X(490), 1.4, Z(400)), new THREE.Vector3(X(870), 1.4, Z(400))];
  const orbs = sources.map((s, i) => {
    const o = sph(0.16, new THREE.MeshBasicMaterial({ color: 0x25d366 }), s.x, s.y, s.z); o.castShadow = false;
    const mid = s.clone().lerp(target, 0.5); mid.y = 3.4;
    return { o, curve: new THREE.QuadraticBezierCurve3(s, mid, target), off: i / sources.length };
  });

  // ---------- kamera & interaksi ----------
  const center = new THREE.Vector3(0, 0, 0.3);
  let baseAz = -0.55, az = -0.55, el = 0.92, dist = 34, dragging = false, lastX = 0, lastY = 0, idle = 0;
  const dom = renderer.domElement;
  dom.style.touchAction = 'pan-y';
  dom.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; idle = 0; });
  addEventListener('pointerup', () => { dragging = false; });
  dom.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    az -= (e.clientX - lastX) * 0.006; el = Math.min(1.35, Math.max(0.45, el + (e.clientY - lastY) * 0.004));
    lastX = e.clientX; lastY = e.clientY;
  });
  let mobile = false;
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    mobile = w < 640; const tallView = w / h < 1;
    dist = tallView ? 52 : w / h < 1.4 ? 40 : 33.5; baseAz = tallView ? -1.35 : -0.55; az = baseAz; el = tallView ? 1.08 : 0.92;
    labelsHost.classList.toggle('compact', mobile);
  }
  new ResizeObserver(resize).observe(host); resize();

  // ---------- animasi ----------
  const v = new THREE.Vector3(), clock = new THREE.Clock();
  let visible = true;
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; }, { threshold: 0.01 }).observe(host);
  const scrCols = [new THREE.Color(0x60a5fa), new THREE.Color(0xa78bfa), new THREE.Color(0x5eead4)];
  const tvCols = [0x38bdf8, 0xf472b6, 0xa3e635, 0xfbbf24];
  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (!dragging && !reduce) { idle += dt; if (idle > 2) az = baseAz + Math.sin(t * 0.12) * 0.35; }
    cam.position.set(center.x + dist * Math.cos(el) * Math.sin(az), dist * Math.sin(el), center.z + dist * Math.cos(el) * Math.cos(az));
    cam.lookAt(center);
    if (!reduce) {
      people.forEach((p, i) => {
        p.head.rotation.y = Math.sin(t * 0.7 + p.t) * 0.25;
        p.body.position.y = (p.sit ? 0.52 : 0) + Math.abs(Math.sin(t * 6 + p.t)) * 0.015;
        p.armL.rotation.x = 1.2 + Math.sin(t * 12 + p.t) * 0.08; p.armR.rotation.x = 1.2 + Math.cos(t * 12 + p.t) * 0.08;
      });
      arif.g.position.x = X(560) + Math.sin(t * 0.5) * 0.4;
      screens.forEach((s, i) => s.material.color.copy(scrCols[Math.floor(t * 0.6 + i) % 3]));
      bars.forEach((b, i) => { const h = b.userData.h * (0.7 + 0.3 * Math.sin(t * 1.5 + i)); b.scale.y = h / 0.3; b.position.y = 0.55 + h / 2; });
      hrdBars.forEach((b, i) => { b.scale.x = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 0.8 + i)); });
      kanban.forEach((c) => { const ph = ((t + c.userData.o) % 7) / 7; c.position.x = X(975) + Math.min(3, Math.floor(ph * 4)) * 1.0; });
      ring.rotation.z = t * 0.8; ring.material.color.setHSL(0.73, 0.75, 0.55 + 0.1 * Math.sin(t * 3));
      rl.rotation.z = t;
      tv.material.color.set(tvCols[Math.floor(t * 1.5) % tvCols.length]);
      pad.rotation.y = Math.sin(t * 4) * 0.2;
      const ph = (t % 4) / 4, ang = ph * Math.PI * 2;
      cue.position.set(bx + Math.cos(ang) * 1.2, 0.98, bz + Math.sin(ang * 2) * 0.55);
      steam.forEach((s) => { const q = (t * 0.5 + s.userData.o) % 1; s.position.set(X(610) + Math.sin(q * 9) * 0.06, 1.6 + q * 1.0, Z(515)); s.material.opacity = 0.7 * (1 - q); s.scale.setScalar(0.6 + q); });
      lamp.material.color.setHSL(0.13, 0.95, 0.72 + 0.08 * Math.sin(t * 2));
      orbs.forEach((o) => { const q = (t * 0.22 + o.off) % 1; o.curve.getPoint(q, o.o.position); o.o.visible = q < 0.97; o.o.scale.setScalar(q > 0.85 ? (1 - q) * 6.6 : 1); });
    }
    renderer.render(scene, cam);
    // label HTML mengikuti posisi 3D
    const w = host.clientWidth, h = host.clientHeight;
    labels.forEach((L) => {
      v.copy(L.pos).project(cam);
      const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
      L.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
      L.el.style.zIndex = String(1000 - Math.round(v.z * 1000));
    });
    bubbles.forEach((b) => {
      const ph = ((t + 10 - b.delay) % 10) / 10;
      b.el.classList.toggle('on', !reduce && ph > 0.02 && ph < 0.27);
    });
  }
  frame();
  return true;
}
