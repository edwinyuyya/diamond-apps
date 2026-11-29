'use client';
import { useEffect, useState } from 'react';
import AdminBar from '../../../components/admin/AdminBar';

const THEMES = [
  { id: 'normal', name: 'Normal', desc: 'Kuning Toyzone, dipakai sehari-hari', sw: ['#ffd400', '#f27c00', '#0b2d5e'] },
  { id: 'natal', name: 'Natal 🎄', desc: 'Merah-hijau, salju, lampu & banner Natal', sw: ['#c8102e', '#0d5a32', '#f6c343'] },
];

// Pilih tema tampilan toko (langsung berlaku untuk semua pengunjung)
function ThemeCard() {
  const [theme, setTheme] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  useEffect(() => {
    fetch('/api/admin/settings').then((r) => { if (r.status === 401) { location.href = '/admin/login'; return {}; } return r.json(); })
      .then((d) => setTheme(d.settings?.theme || 'normal'));
  }, []);
  const pick = async (id) => {
    if (id === theme || busy) return;
    setBusy(true); setMsg(null);
    const r = await fetch('/api/admin/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ theme: id }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg({ err: d.error || 'Gagal menyimpan tema' });
    setTheme(d.settings.theme);
    setMsg({ ok: `Tema ${THEMES.find((x) => x.id === id).name} aktif. Buka toko untuk melihat hasilnya.` });
  };
  return (
    <section className="adm-card" style={{ marginTop: 16 }}>
      <h2>Tema tampilan toko</h2>
      <p className="adm-muted small" style={{ marginBottom: 12 }}>Ganti warna & hiasan toko sesuai musim. Banner bawaan ikut berganti; banner yang kamu unggah sendiri tetap.</p>
      <div className="adm-themes">
        {THEMES.map((x) => (
          <button key={x.id} type="button" className={`adm-theme ${theme === x.id ? 'on' : ''}`} onClick={() => pick(x.id)} disabled={!theme || busy}>
            <span className="adm-theme-sw">{x.sw.map((c) => <i key={c} style={{ background: c }} />)}</span>
            <b>{x.name}</b><small>{x.desc}</small>
            {theme === x.id && <em>✓ Aktif</em>}
          </button>
        ))}
      </div>
      {msg?.err && <p className="adm-err">{msg.err}</p>}
      {msg?.ok && <p className="adm-ok">{msg.ok}</p>}
    </section>
  );
}

export default function AdminSettings() {
  const [f, setF] = useState({ current: '', next: '', confirm: '' });
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (f.next !== f.confirm) return setMsg({ err: 'Ulangi password baru tidak sama' });
    setBusy(true); setMsg(null);
    const r = await fetch('/api/admin/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ current: f.current, next: f.next }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.status === 401) { location.href = '/admin/login'; return; }
    if (!r.ok) return setMsg({ err: d.error || 'Gagal mengganti password' });
    setF({ current: '', next: '', confirm: '' });
    setMsg({ ok: 'Password berhasil diganti. Perangkat lain yang masih login otomatis dikeluarkan.' });
  };

  return (
    <>
      <AdminBar />
      <main className="adm-wrap adm-page" style={{ maxWidth: 560 }}>
        <h1>Pengaturan</h1>
        <ThemeCard />
        <form className="adm-card" style={{ marginTop: 16 }} onSubmit={submit}>
          <h2>Ganti password admin</h2>
          <label className="adm-field"><span>Password lama</span><input type="password" value={f.current} onChange={set('current')} autoComplete="current-password" required /></label>
          <label className="adm-field"><span>Password baru (minimal 8 karakter)</span><input type="password" value={f.next} onChange={set('next')} autoComplete="new-password" minLength={8} required /></label>
          <label className="adm-field"><span>Ulangi password baru</span><input type="password" value={f.confirm} onChange={set('confirm')} autoComplete="new-password" minLength={8} required /></label>
          {msg?.err && <p className="adm-err">{msg.err}</p>}
          {msg?.ok && <p className="adm-ok">{msg.ok}</p>}
          <button className="adm-btn adm-btn-primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan password baru'}</button>
          <p className="adm-muted small" style={{ marginTop: 12 }}>Setelah diganti, semua perangkat lain yang sedang login harus masuk lagi dengan password baru.</p>
        </form>
      </main>
    </>
  );
}
