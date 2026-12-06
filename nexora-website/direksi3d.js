// Ruang Direksi AI (three.js): Direktur Operasional + asisten, 5 Wakil Direktur, ruang rapat direksi.
// Satu siklus 26 detik: bekerja -> berkumpul -> rapat -> keputusan -> persetujuan owner -> kembali.
import * as THREE from 'three';

export const SIKLUS = 26;
export const TAHAP = [0, 7, 11, 17, 19, 22]; // awal tiap langkah (detik)

export function direksi3D(host, labelsHost, onStep) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d2f0, 1.15));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-10, 22, 12); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 13, bottom: -13, near: 1, far: 60 }); sun.shadow.bias = -0.0006;
  scene.add(sun);

  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
  const B = (c) => new THREE.MeshBasicMaterial({ color: c });
  const box = (w, h, d, mat, x, y, z, p = scene, sh = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = sh; m.receiveShadow = true; p.add(m); return m; };
  const cyl = (rt, rb, h, mat, x, y, z, seg = 20, p = scene) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
  const sph = (r, mat, x, y, z, p = scene) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };

  const labels = [];
  const lab = (html, cls, pos, follow) => { const el = document.createElement('div'); el.className = 'k3-lab ' + cls; el.innerHTML = html; labelsHost.appendChild(el); const L = { el, pos: pos.clone(), follow }; labels.push(L); return L; };

  // ---------- lantai & ruangan ----------
  box(26, 0.3, 21.6, M(0xd9d2ee), 0.5, -0.2, 1.6, scene, false);
  const floor = (x0, z0, x1, z1, c, name) => {
    box(x1 - x0 - 0.02, 0.06, z1 - z0 - 0.02, M(c, { roughness: 0.9 }), (x0 + x1) / 2, 0, (z0 + z1) / 2, scene, false);
    if (name) lab(name, 'room', new THREE.Vector3(x0 + 0.3, 0.05, z0 + 0.45));
  };
  const WADIR_C = [0xeaf3ff, 0xe9f8ef, 0xfff3e2, 0xffecf4, 0xe6f8f5];
  for (let i = 0; i < 5; i++) floor(-12 + i * 4.8, -8, -12 + (i + 1) * 4.8, -3, WADIR_C[i], null);
  floor(-12, -3, 12, -0.6, 0xf6f4fb, 'Koridor');
  floor(-12, -0.6, -7, 8, 0xf6f1ff, 'Ruang Asisten');
  floor(-7, -0.6, -2, 8, 0xefe8ff, 'Direktur Operasional');
  floor(-2, -0.6, 12, 8, 0xfdf7ea, 'Ruang Rapat Direksi');

  const wallMat = M(0xffffff, { roughness: 0.6 }), capMat = M(0x2e2a4a);
  const wall = (x1, z1, x2, z2, tall = 1.0) => {
    const horiz = z1 === z2, len = Math.abs(horiz ? x2 - x1 : z2 - z1) + 0.15;
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    box(horiz ? len : 0.15, tall, horiz ? 0.15 : len, wallMat, cx, tall / 2, cz);
    box(horiz ? len : 0.17, 0.05, horiz ? 0.17 : len, capMat, cx, tall + 0.025, cz, scene, false);
  };
  // luar
  wall(-12, -8, 12, -8, 1.8); wall(-12, -8, -12, 8, 1.8); wall(12, -8, 12, 8); wall(-12, 8, 12, 8);
  // sekat ruang wadir + dinding selatan dengan pintu (celah di x0+3.4..x0+4.4)
  for (let i = 0; i < 5; i++) {
    const x0 = -12 + i * 4.8;
    if (i > 0) wall(x0, -8, x0, -3, 1.4);
    wall(x0, -3, x0 + 3.3, -3); wall(x0 + 4.5, -3, x0 + 4.8, -3);
  }
  // dinding utara blok bawah (pintu asisten di -10..-8.8, pintu rapat di 0..1.2)
  wall(-12, -0.6, -10.1, -0.6); wall(-8.7, -0.6, -0.1, -0.6); wall(1.3, -0.6, 12, -0.6);
  // sekat asisten|direktur dan direktur|rapat (pintu di z 5.9..7.1)
  wall(-7, -0.6, -7, 5.8); wall(-7, 7.2, -7, 8); wall(-2, -0.6, -2, 5.8); wall(-2, 7.2, -2, 8);

  // ---------- perabot ----------
  const deskMat = M(0xe2cfb2), legMat = M(0xbfa47e), dark = M(0x1f2937), chairMat = M(0x94a3b8);
  const screens = [];
  const desk = (x, z, w = 2.0, d = 0.9, mon = true) => {
    box(w, 0.07, d, deskMat, x, 0.75, z);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(0.06, 0.72, 0.06, legMat, x + a * (w / 2 - 0.08), 0.36, z + b * (d / 2 - 0.08)));
    if (mon) { box(0.9, 0.5, 0.05, dark, x, 1.1, z + d / 2 - 0.15); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.42), B(0x60a5fa)); s.rotation.y = Math.PI; s.position.set(x, 1.1, z + d / 2 - 0.18); scene.add(s); screens.push(s); }
  };
  const chair = (x, z, face) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = face; scene.add(g); cyl(0.3, 0.3, 0.08, chairMat, 0, 0.48, 0, 18, g); box(0.58, 0.55, 0.08, chairMat, 0, 0.78, 0.28, g); cyl(0.04, 0.04, 0.44, M(0x64748b), 0, 0.24, 0, 8, g); };
  const plant = (x, z) => { cyl(0.2, 0.16, 0.35, M(0xb45309), x, 0.18, z); sph(0.32, M(0x4ade80), x, 0.62, z); };

  // ruang wadir: meja + kursi (orang duduk di utara meja, menghadap selatan)
  const WADIR = [
    ['Bima', 'Wadir Perencanaan Usaha', 0x2563eb, { hair: 0x1f2937 }],
    ['Citra', 'Wadir Keuangan & Pembelian', 0x059669, { hijab: 0xa78bfa }],
    ['Dewi', 'Wadir SDM', 0xd97706, { hijab: 0xf9a8d4 }],
    ['Eko', 'Wadir Marketing', 0xdb2777, { hair: 0x111827 }],
    ['Fajar', 'Wadir Customer Relation', 0x0d9488, { hair: 0x78350f }],
  ];
  const homeW = [];
  WADIR.forEach((w, i) => {
    const cx = -12 + i * 4.8 + 2.0;
    desk(cx, -5.7); chair(cx, -6.55, Math.PI); plant(-12 + i * 4.8 + 4.3, -7.4);
    box(1.2, 0.8, 0.05, M(0xffffff), -12 + i * 4.8 + 0.9, 1.3, -7.9); // papan
    homeW.push(new THREE.Vector3(cx, 0, -6.55));
    lab(`<b>${w[1]}</b>`, 'room2', new THREE.Vector3(-12 + i * 4.8 + 2.4, 0.05, -3.55));
  });
  // asisten & direktur
  desk(-9.5, 2.9); chair(-9.5, 2.05, Math.PI); plant(-11.4, 7.4); box(1.0, 1.2, 0.5, M(0xd6c3a5), -11.3, 0.6, 0.1);
  desk(-4.5, 3.4, 2.6, 1.1); chair(-4.5, 2.4, Math.PI); plant(-2.6, 0);
  box(2.6, 0.45, 0.9, M(0x8b5cf6), -4.5, 0.25, 6.9); box(2.6, 0.6, 0.25, M(0x7c3aed), -4.5, 0.5, 7.3); // sofa
  const homeAs = new THREE.Vector3(-9.5, 0, 2.05), homeDir = new THREE.Vector3(-4.5, 0, 2.4);
  // ruang rapat: meja panjang, kursi, layar agenda
  box(7.6, 0.1, 2.3, M(0x8b6b4a), 5.6, 0.78, 4.0); cyl(0.25, 0.4, 0.74, legMat, 3.0, 0.37, 4.0); cyl(0.25, 0.4, 0.74, legMat, 8.2, 0.37, 4.0);
  const SEAT = [[3.6, 2.45, Math.PI], [5.6, 2.45, Math.PI], [7.6, 2.45, Math.PI], [4.6, 5.55, 0], [6.6, 5.55, 0]]
    .map(([x, z, f]) => { chair(x, z, f); return { p: new THREE.Vector3(x, 0, z), f }; });
  const seatDir = { p: new THREE.Vector3(10.0, 0, 4.0), f: Math.PI / 2 }; chair(10.0, 4.0, Math.PI / 2);
  const seatAs = { p: new THREE.Vector3(1.2, 0, 4.0), f: -Math.PI / 2 }; chair(1.2, 4.0, -Math.PI / 2);
  box(0.1, 1.8, 3.4, dark, -1.85, 1.5, 4.0);
  const agenda = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), B(0xffffff)); agenda.rotation.y = Math.PI / 2; agenda.position.set(-1.78, 1.5, 4.0); scene.add(agenda);
  const agendaBars = [];
  for (let i = 0; i < 5; i++) { const b = box(0.02, 0.18, 1.6, B([0x2563eb, 0x059669, 0xd97706, 0xdb2777, 0x0d9488][i]), -1.76, 2.05 - i * 0.27, 3.6, scene, false); agendaBars.push(b); }
  plant(11.4, 0.0); plant(11.4, 7.4);

  // ponsel owner di luar gedung
  const phone = new THREE.Group(); phone.position.set(6.2, 0, 10.3); scene.add(phone);
  box(1.1, 0.5, 1.1, M(0xe5e7eb), 0, 0.25, 0, phone);
  box(0.8, 1.5, 0.12, dark, 0, 1.3, 0, phone);
  const phoneScr = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.3), B(0x25d366)); phoneScr.position.set(0, 1.3, 0.065); phone.add(phoneScr);
  phone.rotation.y = 0;
  lab('<b>📱 Anda (Owner)</b><span>menerima ringkasan di WhatsApp</span>', 'tag you', new THREE.Vector3(8.6, 0.05, 10.4));

  // ---------- orang ----------
  const skin = M(0xf2c9a0), legM = M(0x334155);
  function person(shirt, { hijab, hair = 0x3b2a20 } = {}) {
    const g = new THREE.Group(); scene.add(g);
    const body = new THREE.Group(); g.add(body);
    const legL = cyl(0.1, 0.1, 0.8, legM, -0.12, 0.4, 0, 10, body), legR = cyl(0.1, 0.1, 0.8, legM, 0.12, 0.4, 0, 10, body);
    cyl(0.26, 0.32, 0.72, M(shirt), 0, 1.18, 0, 20, body);
    const head = new THREE.Group(); head.position.y = 1.76; body.add(head);
    if (hijab) { sph(0.25, M(hijab), 0, 0, 0.02, head); sph(0.19, skin, 0, 0.01, -0.08, head); }
    else { sph(0.21, skin, 0, 0, 0, head); const h = sph(0.22, M(hair), 0, 0.06, 0.04, head); h.scale.set(1, 0.75, 1); }
    const armL = cyl(0.07, 0.07, 0.55, M(shirt), -0.32, 1.2, 0, 10, body), armR = cyl(0.07, 0.07, 0.55, M(shirt), 0.32, 1.2, 0, 10, body);
    return { g, body, head, legL, legR, armL, armR, t: Math.random() * 6 };
  }
  // jalur: rumah -> pintu -> koridor -> ruang rapat -> kursi
  const P = (x, z) => new THREE.Vector3(x, 0, z);
  const actors = [];
  const tagOf = (name, role, extra = '') => lab(`<b>${name}</b><span>${role}</span>`, 'tag' + extra, P(0, 0));
  WADIR.forEach((w, i) => {
    const p = person(w[2], w[3]); const x0 = -12 + i * 4.8, cx = x0 + 2.0, s = SEAT[i];
    const path = [homeW[i].clone(), P(cx + 1.0, -6.55), P(x0 + 3.9, -5.2), P(x0 + 3.9, -1.8), P(0.6, -1.8), P(0.6, 1.2), P(s.p.x, s.p.z < 4 ? 1.6 : 6.6), s.p.clone()];
    actors.push({ p, path, homeF: Math.PI, seatF: s.f, tag: lab(`<b>${w[0]}</b>`, 'tag nm', P(0, 0)), delay: i * 0.18 });
  });
  const dirP = person(0x7c3aed, { hair: 0x1f2937 });
  actors.push({ p: dirP, path: [homeDir.clone(), P(-3.2, 2.4), P(-3.2, 6.5), P(-1.0, 6.5), P(10.0, 6.5), seatDir.p.clone()], homeF: Math.PI, seatF: seatDir.f, tag: tagOf('Adi', 'Direktur Operasional', ' lead'), delay: 0.1 });
  const asP = person(0x6d28d9, { hijab: 0xc4b5fd });
  actors.push({ p: asP, path: [homeAs.clone(), P(-8.3, 2.05), P(-8.3, 6.5), P(-6.0, 6.5), P(-3.2, 6.5), P(-1.0, 6.5), P(1.2, 6.5), seatAs.p.clone()], homeF: Math.PI, seatF: seatAs.f, tag: tagOf('Nadia', 'Asisten'), delay: 0.25 });
  actors.forEach((a) => { let L = 0; a.seg = [0]; for (let k = 1; k < a.path.length; k++) { L += a.path[k].distanceTo(a.path[k - 1]); a.seg.push(L); } a.len = L; });
  const along = (a, u, out) => {
    const d = u * a.len; let k = 1; while (k < a.seg.length - 1 && a.seg[k] < d) k++;
    const t = (d - a.seg[k - 1]) / Math.max(1e-6, a.seg[k] - a.seg[k - 1]);
    out.lerpVectors(a.path[k - 1], a.path[k], Math.min(1, Math.max(0, t))); return Math.atan2(a.path[k].x - a.path[k - 1].x, a.path[k].z - a.path[k - 1].z);
  };

  // gelembung: [aktor, teks, mulai, selesai]
  const BUB = [
    [0, 'Membaca data penjualan & tren', 1, 6], [1, 'Cek kas & harga kain', 1.6, 6.4], [2, 'Rekap kapasitas penjahit', 2.2, 6.6], [3, 'Cek omzet live & iklan', 2.8, 6.8], [4, 'Cek pelanggan lama', 3.4, 6.9],
    [5, 'Menyusun agenda rapat', 0.5, 4], [6, 'Menyiapkan bahan rapat', 3.8, 6.8],
    [0, 'Permintaan seragam sekolah naik di Januari', 11, 12.6], [1, 'Margin aman 28% bila kain dibeli Desember', 12.4, 14], [2, 'Perlu 4 penjahit borongan tambahan', 13.8, 15.2], [3, 'Siapkan promo "Seragam Ready Januari"', 15, 16.4], [4, '18 sekolah lama siap ditawari ulang', 16.2, 17.6],
    [5, 'Usulan: produksi 1.000 pcs, kain Rp45 jt. Minta SETUJU owner', 17.4, 20.6], [6, 'Ringkasan terkirim ke WhatsApp owner', 19.6, 21.6],
  ].map(([i, txt, s, e]) => ({ i, s, e, L: lab(txt, 'bub', P(0, 0)) }));
  const ownerBub = lab('SETUJU ✓', 'bub ok', new THREE.Vector3(6.2, 2.6, 10.3));
  const orb = sph(0.2, B(0x25d366), 0, 0, 0); orb.castShadow = false;
  const orbCurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(1.2, 1.6, 4.0), new THREE.Vector3(3.5, 4.5, 8.5), new THREE.Vector3(6.2, 1.9, 10.3));

  // ---------- kamera ----------
  const center = new THREE.Vector3(1.2, 0, 1.4);
  let baseAz = -0.5, az = baseAz, el = 0.95, dist = 34, dragging = false, lx = 0, ly = 0, idle = 0;
  const dom = renderer.domElement; dom.style.touchAction = 'pan-y';
  dom.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; idle = 0; });
  addEventListener('pointerup', () => { dragging = false; });
  dom.addEventListener('pointermove', (e) => { if (!dragging) return; az -= (e.clientX - lx) * 0.006; el = Math.min(1.35, Math.max(0.45, el + (e.clientY - ly) * 0.004)); lx = e.clientX; ly = e.clientY; });
  function resize() {
    const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const tall = w / h < 1; dist = tall ? 56 : w / h < 1.4 ? 44 : 35; baseAz = tall ? -1.3 : -0.5; az = baseAz; el = tall ? 1.08 : 0.95;
    labelsHost.classList.toggle('compact', w < 640);
  }
  new ResizeObserver(resize).observe(host); resize();

  // ---------- animasi ----------
  let visible = true; new IntersectionObserver((es) => { visible = es[0].isIntersecting; }, { threshold: 0.01 }).observe(host);
  const clock = new THREE.Clock(), v = new THREE.Vector3(), tmp = new THREE.Vector3();
  let lastStep = -1;
  const scrCols = [new THREE.Color(0x60a5fa), new THREE.Color(0xa78bfa), new THREE.Color(0x5eead4)];
  function pose(a, seated, walking, t) {
    const p = a.p;
    p.body.position.y = seated ? -0.35 : 0;
    const sw = walking ? Math.sin(t * 9 + a.p.t) * 0.5 : 0;
    p.legL.rotation.x = seated ? -1.45 : sw; p.legR.rotation.x = seated ? -1.45 : -sw;
    p.legL.position.z = p.legR.position.z = seated ? -0.3 : 0; p.legL.position.y = p.legR.position.y = seated ? 0.62 : 0.4;
    p.armL.rotation.x = seated ? 1.1 + Math.sin(t * 12 + p.t) * 0.06 : -sw * 0.8; p.armR.rotation.x = seated ? 1.1 + Math.cos(t * 12 + p.t) * 0.06 : sw * 0.8;
    p.armL.position.z = p.armR.position.z = seated ? -0.18 : 0;
  }
  function frame() {
    requestAnimationFrame(frame); if (!visible) return;
    const dt = Math.min(clock.getDelta(), 0.05), T = clock.elapsedTime, t = reduce ? 13 : T % SIKLUS;
    if (!dragging && !reduce) { idle += dt; if (idle > 2) az = baseAz + Math.sin(T * 0.12) * 0.35; }
    cam.position.set(center.x + dist * Math.cos(el) * Math.sin(az), dist * Math.sin(el), center.z + dist * Math.cos(el) * Math.cos(az)); cam.lookAt(center);
    actors.forEach((a) => {
      let u, walking = false, seated = true, face;
      const go0 = 7 + a.delay, go1 = 11 - 0.3 + a.delay * 0.5, bk0 = 22 + a.delay, bk1 = 25.6;
      if (t < go0) u = 0; else if (t < go1) { u = (t - go0) / (go1 - go0); walking = true; seated = false; }
      else if (t < bk0) u = 1; else if (t < bk1) { u = 1 - (t - bk0) / (bk1 - bk0); walking = true; seated = false; } else u = 0;
      const dir = along(a, u, a.p.g.position);
      if (walking) face = (t >= bk0 ? dir : dir + Math.PI); else face = u === 1 ? a.seatF : a.homeF;
      a.p.g.rotation.y = face; pose(a, seated, walking, T);
      a.p.head.rotation.y = seated ? Math.sin(T * 0.7 + a.p.t) * 0.25 : 0;
      a.tag.pos.set(a.p.g.position.x, 0.05, a.p.g.position.z + 0.75);
    });
    screens.forEach((s, i) => s.material.color.copy(scrCols[Math.floor(T * 0.6 + i) % 3]));
    agendaBars.forEach((b, i) => { const on = t >= 11 + i * 1.3 && t < 17.6 + 3; b.scale.z = on ? 1 : 0.35; b.position.z = on ? 4.0 : 3.25; });
    BUB.forEach((b) => { const on = !reduce && t >= b.s && t < b.e; b.L.el.classList.toggle('on', on); const a = actors[b.i].p.g.position; b.L.pos.set(a.x, 2.45, a.z); });
    ownerBub.el.classList.toggle('on', !reduce && t >= 21 && t < 23.5);
    if (t >= 19.6 && t < 21) { orb.visible = true; orbCurve.getPoint((t - 19.6) / 1.4, orb.position); } else orb.visible = false;
    phoneScr.material.color.setHex(t >= 20.8 && t < 23.5 ? 0x22c55e : 0x1e3a5f);
    renderer.render(scene, cam);
    const w = host.clientWidth, h = host.clientHeight;
    labels.forEach((L) => { v.copy(L.pos).project(cam); L.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * w}px,${(-v.y * 0.5 + 0.5) * h}px) translate(-50%,-50%)`; L.el.style.zIndex = String(1000 - Math.round(v.z * 1000)); });
    let step = 0; for (let k = 0; k < TAHAP.length; k++) if (t >= TAHAP[k]) step = k;
    if (step !== lastStep) { lastStep = step; onStep && onStep(step); }
  }
  frame();
}
