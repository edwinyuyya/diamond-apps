import { Composition } from "remotion";
import { AcKotor } from "./AcKotor";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="AcKotor" component={AcKotor} durationInFrames={450} fps={30} width={1080} height={1920} />
    </>
  );
};
