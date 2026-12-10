import React from "react";
import { Easing, Interactive, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ACUnit } from "../components/ACUnit";
import { Particles } from "../components/Particles";
import { SceneHeading } from "../components/SceneHeading";
import { bodyFont, C, headlineFont } from "../theme";

const textSchema = {
  ...Interactive.backgroundSchema,
  title: { type: "string", default: "", description: "Judul" },
  subtitle: { type: "string", default: "", description: "Keterangan" },
} as const;

type TextProps = { readonly title: string; readonly subtitle: string };

// The AC unit that sits in the middle band (y 600-900) of every scene.
const CenterAC: React.FC<{ readonly dirt: number; readonly led: string; readonly shake?: number; readonly top?: number }> = ({ dirt, led, shake = 0, top = 640 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div
      style={{
        position: "absolute",
        left: 160,
        top,
        translate: `${Math.sin(frame * 1.7) * shake}px ${interpolate(frame, [0, 0.5 * fps], [-80, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        })}px`,
      }}
    >
      <ACUnit dirt={dirt} led={led} />
    </div>
  );
};

// ---------------- 1. Hook ----------------
const HookInner: React.FC<TextProps> = ({ title, subtitle }) => (
  <>
    <CenterAC dirt={1} led={C.red} shake={4} top={700} />
    <Particles kind="dust" count={26} x={540} y={960} spread={520} travel={360} />
    <SceneHeading title={title} titleColor={C.red} subtitle={subtitle} />
  </>
);
export const HookScene = Interactive.create({ Component: HookInner, layout: "absolute-fill", schema: textSchema });

// ---------------- 2. Breathing ----------------
const Kid: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cough = Math.max(0, Math.sin((frame / fps) * Math.PI * 2.4));
  return (
    <div style={{ position: "absolute", left: 360, top: 1190, width: 360, height: 300, translate: `0px ${-cough * 12}px` }}>
      <svg viewBox="0 0 360 300" width={360} height={300}>
        <circle cx="180" cy="150" r="130" fill="#f0c58f" />
        <path d="M60 110 Q70 20 180 18 Q290 20 300 110 Q240 70 180 72 Q120 70 60 110 Z" fill="#2a1c15" />
        <path d="M110 140 q 22 -16 44 0" stroke="#2a1c15" strokeWidth="9" fill="none" strokeLinecap="round" />
        <path d="M206 140 q 22 -16 44 0" stroke="#2a1c15" strokeWidth="9" fill="none" strokeLinecap="round" />
        <ellipse cx="180" cy="208" rx={22 + cough * 10} ry={18 + cough * 14} fill="#8a2418" />
        <circle cx="105" cy="185" r="18" fill="#ff8f8f" opacity="0.6" />
        <circle cx="255" cy="185" r="18" fill="#ff8f8f" opacity="0.6" />
      </svg>
      <div
        style={{
          position: "absolute",
          left: 300,
          top: 10,
          fontFamily: headlineFont,
          fontSize: 64,
          color: C.red,
          rotate: "-8deg",
          opacity: cough > 0.35 ? 1 : 0,
        }}
      >
        uhuk!
      </div>
    </div>
  );
};
const BreathingInner: React.FC<TextProps> = ({ title, subtitle }) => (
  <>
    <CenterAC dirt={1} led={C.red} top={850} />
    <Particles kind="germ" count={12} x={540} y={1110} spread={560} travel={150} />
    <Kid />
    <SceneHeading badge="1" badgeColor={C.red} title={title} titleColor={C.red} subtitle={subtitle} />
  </>
);
export const BreathingScene = Interactive.create({ Component: BreathingInner, layout: "absolute-fill", schema: textSchema });

// ---------------- 3. Electricity ----------------
const Meter: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const needle = interpolate(frame, [0.3 * fps, 2.2 * fps], [-70, 62], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.3, 0, 0.2, 1),
  }) + Math.sin(frame * 0.9) * 2;
  return (
    <div style={{ position: "absolute", left: 190, top: 640 }}>
      <svg viewBox="0 0 700 600" width={700} height={600}>
        <path d="M70 420 A 280 280 0 0 1 630 420" fill="none" stroke="#3fae55" strokeWidth="56" strokeDasharray="300 1000" />
        <path d="M70 420 A 280 280 0 0 1 630 420" fill="none" stroke="#ffc61a" strokeWidth="56" strokeDasharray="0 300 280 1000" />
        <path d="M70 420 A 280 280 0 0 1 630 420" fill="none" stroke={C.red} strokeWidth="56" strokeDasharray="0 580 400 1000" />
        <g transform={`translate(350 420) rotate(${needle})`}>
          <rect x="-10" y="-250" width="20" height="250" rx="10" fill={C.navy} />
        </g>
        <circle cx="350" cy="420" r="38" fill={C.navy} />
        <path d="M330 470 L300 560 L350 530 L330 600 L410 500 L360 520 L385 470 Z" fill="#ffc61a" stroke={C.orange} strokeWidth="6" />
      </svg>
    </div>
  );
};
const BillArrow: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 1260,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: 24,
        opacity: interpolate(frame, [1.0 * fps, 1.3 * fps], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        translate: interpolate(frame, [1.0 * fps, 1.7 * fps], ["0px 60px", "0px 0px"], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.spring({ damping: 10 }),
        }),
      }}
    >
      <div style={{ fontFamily: headlineFont, fontSize: 72, color: C.navy }}>TAGIHAN</div>
      <svg viewBox="0 0 120 140" width={110} height={128}>
        <path d="M60 6 L114 70 L80 70 L80 134 L40 134 L40 70 L6 70 Z" fill={C.red} />
      </svg>
    </div>
  );
};
const ElectricityInner: React.FC<TextProps> = ({ title, subtitle }) => (
  <>
    <Meter />
    <BillArrow />
    <SceneHeading badge="2" badgeColor={C.orange} title={title} titleColor={C.orange} subtitle={subtitle} />
  </>
);
export const ElectricityScene = Interactive.create({ Component: ElectricityInner, layout: "absolute-fill", schema: textSchema });

// ---------------- 4. Damage ----------------
const Warning: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div
      style={{
        position: "absolute",
        left: 380,
        top: 1100,
        scale: interpolate(frame, [0.7 * fps, 1.1 * fps], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.spring({ damping: 9 }),
          output: "perceptual-scale",
        }),
        rotate: `${Math.sin(frame * 0.5) * 4}deg`,
      }}
    >
      <svg viewBox="0 0 320 290" width={320} height={290}>
        <path d="M160 14 L306 270 L14 270 Z" fill="#ffc61a" stroke={C.red} strokeWidth="18" strokeLinejoin="round" />
        <rect x="146" y="92" width="28" height="104" rx="14" fill={C.navy} />
        <circle cx="160" cy="228" r="17" fill={C.navy} />
      </svg>
    </div>
  );
};
const DamageInner: React.FC<TextProps> = ({ title, subtitle }) => (
  <>
    <CenterAC dirt={1} led={C.red} shake={9} top={760} />
    <Particles kind="smoke" count={14} x={540} y={780} spread={700} travel={-140} />
    <Warning />
    <SceneHeading badge="3" badgeColor={C.navy} title={title} titleColor={C.navy} subtitle={subtitle} />
  </>
);
export const DamageScene = Interactive.create({ Component: DamageInner, layout: "absolute-fill", schema: textSchema });

// ---------------- 5. Call to action ----------------
const Contact: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div
      style={{
        position: "absolute",
        left: 80,
        right: 80,
        top: 1010,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity: interpolate(frame, [0.6 * fps, 0.9 * fps], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        translate: interpolate(frame, [0.6 * fps, 1.1 * fps], ["0px 40px", "0px 0px"], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
      }}
    >
      <div style={{ fontFamily: headlineFont, fontSize: 76, color: C.navy }}>REJEKI UTAMA AC</div>
      <div
        style={{
          marginTop: 22,
          padding: "18px 44px",
          borderRadius: 999,
          background: C.orange,
          color: C.white,
          fontFamily: headlineFont,
          fontSize: 78,
          scale: interpolate(frame, [1.2 * fps, 1.5 * fps, 1.8 * fps], [1, 1.06, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        }}
      >
        0813-2766-0660
      </div>
      <div style={{ marginTop: 18, fontFamily: bodyFont, fontWeight: 600, fontSize: 46, color: C.navy }}>Hubungi kami untuk cuci &amp; servis AC</div>
    </div>
  );
};
const CtaInner: React.FC<TextProps> = ({ title, subtitle }) => (
  <>
    <CenterAC dirt={0} led={C.sky} top={600} />
    <Particles kind="cold" count={10} x={540} y={860} spread={600} travel={120} />
    <Particles kind="sparkle" count={6} x={540} y={600} spread={820} travel={-120} />
    <Contact />
    <SceneHeading title={title} titleColor={C.sky} subtitle={subtitle} />
  </>
);
export const CtaScene = Interactive.create({ Component: CtaInner, layout: "absolute-fill", schema: textSchema });
