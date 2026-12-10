import React from "react";

type Props = {
  /** 0 = clean, 1 = very dirty */
  readonly dirt: number;
  /** LED colour on the right of the unit */
  readonly led: string;
  readonly style?: React.CSSProperties;
};

// Split AC indoor unit, drawn as SVG. 760 x 300 viewBox.
export const ACUnit: React.FC<Props> = ({ dirt, led, style }) => {
  return (
    <svg viewBox="0 0 760 300" width={760} height={300} style={style}>
      <rect x="10" y="10" width="740" height="230" rx="44" fill="#ffffff" stroke="#b7c8dc" strokeWidth="6" />
      <rect x="240" y="60" width="280" height="16" rx="8" fill="#dbe6f3" />
      <rect x="50" y="160" width="660" height="36" rx="18" fill="#dbe6f3" />
      <circle cx="680" cy="68" r="13" fill={led} />
      <rect x="50" y="222" width="660" height="18" rx="9" fill="#7f95b5" />
      {/* dust layer */}
      <g opacity={dirt}>
        <rect x="10" y="10" width="740" height="230" rx="44" fill="#8a7a5c" opacity={0.28} />
        {[
          [90, 40, 30], [180, 120, 22], [330, 105, 26], [470, 40, 20], [560, 125, 30],
          [640, 175, 18], [120, 200, 20], [400, 200, 24], [700, 120, 16], [260, 30, 14],
        ].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill="#6b5a3e" opacity={0.55} />
        ))}
        <path d="M60 230 q 30 40 10 70 M200 232 q 20 30 -5 55 M520 232 q 25 35 5 60" stroke="#5b4a30" strokeWidth="10" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
};
