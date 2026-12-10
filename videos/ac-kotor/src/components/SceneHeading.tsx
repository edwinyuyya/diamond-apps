import React from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { bodyFont, C, headlineFont } from "../theme";

type Props = {
  readonly badge?: string;
  readonly badgeColor?: string;
  readonly title: string;
  readonly titleColor: string;
  readonly subtitle: string;
};

// Number badge + headline + supporting line, inside the Reels-safe top band.
export const SceneHeading: React.FC<Props> = ({ badge, badgeColor = C.red, title, titleColor, subtitle }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top: 190, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
      {badge ? (
        <div
          style={{
            width: 132,
            height: 132,
            borderRadius: "50%",
            background: badgeColor,
            color: C.white,
            fontFamily: headlineFont,
            fontSize: 84,
            lineHeight: "132px",
            marginBottom: 26,
            boxShadow: "0 10px 0 rgba(0,0,0,0.12)",
            scale: interpolate(frame, [0, 0.45 * fps], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.spring({ damping: 12 }),
              output: "perceptual-scale",
            }),
          }}
        >
          {badge}
        </div>
      ) : null}
      <div
        style={{
          fontFamily: headlineFont,
          fontSize: 108,
          lineHeight: 1.04,
          color: titleColor,
          opacity: interpolate(frame, [0.1 * fps, 0.35 * fps], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          translate: interpolate(frame, [0.1 * fps, 0.55 * fps], ["0px 60px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        {title}
      </div>
      <div
        style={{
          marginTop: 22,
          fontFamily: bodyFont,
          fontWeight: 600,
          fontSize: 50,
          lineHeight: 1.2,
          color: C.navy,
          opacity: interpolate(frame, [0.45 * fps, 0.75 * fps], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        }}
      >
        {subtitle}
      </div>
    </div>
  );
};
