'use client';
import { useEffect, useState } from 'react';

// Salju turun pelan di seluruh halaman (tema Natal). Tidak menghalangi klik,
// dan mati otomatis kalau pengunjung memilih "kurangi animasi" di HP/komputernya.
export default function Snow({ count = 34 }) {
  const [flakes, setFlakes] = useState([]);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const n = window.innerWidth < 700 ? Math.round(count * 0.55) : count;
    setFlakes(Array.from({ length: n }, (_, i) => ({
      left: Math.random() * 100,
      size: 4 + Math.random() * 7,
      dur: 9 + Math.random() * 12,
      delay: -Math.random() * 20,
      drift: (Math.random() * 2 - 1) * 60,
      op: 0.45 + Math.random() * 0.45,
      key: i,
    })));
  }, [count]);
  if (!flakes.length) return null;
  return (
    <div className="snow" aria-hidden="true">
      {flakes.map((f) => (
        <i key={f.key} style={{ left: `${f.left}%`, width: f.size, height: f.size, opacity: f.op, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, '--drift': `${f.drift}px` }} />
      ))}
    </div>
  );
}
