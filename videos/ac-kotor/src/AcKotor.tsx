import { Track, useVideoConfig } from "remotion";
import { BreathingScene, CtaScene, DamageScene, ElectricityScene, HookScene } from "./scenes/Scenes";

// 15-second Reel: dirty AC -> 3 dangers -> call to action.
export const AcKotor = () => {
  const { fps } = useVideoConfig();
  return (
    <Track name="Adegan">
      <HookScene
        name="Pembuka"
        durationInFrames={2.5 * fps}
        title="AC kamu kotor?"
        subtitle="Awas, ini 3 bahayanya!"
        style={{ backgroundColor: "#fff3e0" }}
      />
      <BreathingScene
        name="1. Pernapasan"
        from={2.5 * fps}
        durationInFrames={3 * fps}
        title="Bisa ganggu pernapasan"
        subtitle="Debu & kuman ikut terhirup"
        style={{ backgroundColor: "#fff0f0" }}
      />
      <ElectricityScene
        name="2. Listrik boros"
        from={5.5 * fps}
        durationInFrames={3 * fps}
        title="Listrik jadi boros"
        subtitle="AC kerja lebih berat, tagihan naik"
        style={{ backgroundColor: "#fffbe6" }}
      />
      <DamageScene
        name="3. Cepat rusak"
        from={8.5 * fps}
        durationInFrames={3 * fps}
        title="AC cepat rusak"
        subtitle="Mesin dipaksa bekerja terlalu keras"
        style={{ backgroundColor: "#eef3ff" }}
      />
      <CtaScene
        name="Ajakan"
        from={11.5 * fps}
        durationInFrames={3.5 * fps}
        title="Cuci AC rutin!"
        subtitle="Udara sehat, listrik hemat, AC awet"
        style={{ backgroundColor: "#e6f6ff" }}
      />
    </Track>
  );
};
