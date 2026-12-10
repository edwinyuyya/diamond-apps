import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";

type Kind = "dust" | "germ" | "cold" | "smoke" | "sparkle";

type Props = {
  readonly kind: Kind;
  readonly count: number;
  /** emitter origin, in px inside the parent */
  readonly x: number;
  readonly y: number;
  /** horizontal spread and vertical travel, in px */
  readonly spread: number;
  readonly travel: number;
  readonly startFrame?: number;
};

// Deterministic pseudo-random in [0, 1)
const rand = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const Shape: React.FC<{ readonly kind: Kind; readonly size: number; readonly spin: number }> = ({ kind, size, spin }) => {
  if (kind === "germ") {
    return (
      <svg width={size} height={size} viewBox="-50 -50 100 100" style={{ rotate: `${spin}deg` }}>
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (i * Math.PI) / 4;
          return <line key={i} x1={Math.cos(a) * 26} y1={Math.sin(a) * 26} x2={Math.cos(a) * 44} y2={Math.sin(a) * 44} stroke="#3f8f2f" strokeWidth="8" strokeLinecap="round" />;
        })}
        <circle r="30" fill="#6cc24a" />
        <circle cx="-10" cy="-6" r="6" fill="#1d3b12" />
        <circle cx="10" cy="-6" r="6" fill="#1d3b12" />
        <path d="M-12 12 q 12 -10 24 0" stroke="#1d3b12" strokeWidth="5" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "sparkle") {
    return (
      <svg width={size} height={size} viewBox="-50 -50 100 100" style={{ rotate: `${spin}deg` }}>
        <path d="M0 -46 L12 -12 L46 0 L12 12 L0 46 L-12 12 L-46 0 L-12 -12 Z" fill="#ffc61a" />
      </svg>
    );
  }
  if (kind === "cold") {
    return (
      <svg width={size} height={size} viewBox="-50 -50 100 100" style={{ rotate: `${spin}deg` }}>
        {[0, 60, 120].map((d) => (
          <line key={d} x1={-40} y1={0} x2={40} y2={0} stroke="#5db8ff" strokeWidth="9" strokeLinecap="round" transform={`rotate(${d})`} />
        ))}
      </svg>
    );
  }
  const color = kind === "smoke" ? "#9aa3ad" : "#8a7a5c";
  return <div style={{ width: size, height: size, borderRadius: "50%", background: color, opacity: kind === "smoke" ? 0.75 : 0.85 }} />;
};

export const Particles: React.FC<Props> = ({ kind, count, x, y, spread, travel, startFrame = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const life = 1.6 * fps;
  return (
    <>
      {Array.from({ length: count }).map((_, i) => {
        const offset = rand(i + 1) * life;
        const local = frame - startFrame - offset;
        if (local < 0) return null;
        const u = (local % life) / life;
        const dx = (rand(i + 7) - 0.5) * spread * u + Math.sin(u * 6 + i) * 14;
        const dy = travel * u;
        const base = kind === "germ" ? 70 : kind === "sparkle" ? 64 : kind === "cold" ? 54 : kind === "smoke" ? 90 : 26;
        const size = base * (0.6 + rand(i + 3) * 0.6) * (kind === "smoke" ? 0.6 + u : 1);
        const opacity = interpolate(u, [0, 0.12, 0.75, 1], [0, 1, 1, 0]);
        return (
          <div key={i} style={{ position: "absolute", left: x + dx - size / 2, top: y + dy - size / 2, opacity }}>
            <Shape kind={kind} size={size} spin={u * 240 + i * 30} />
          </div>
        );
      })}
    </>
  );
};
