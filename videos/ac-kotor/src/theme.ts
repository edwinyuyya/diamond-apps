import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Fonts are bundled locally in public/fonts (Archivo Black and Poppins, SIL Open Font License),
// so rendering never depends on fetching Google Fonts at render time.
export const headlineFont = "Archivo Black";
export const bodyFont = "Poppins";

loadFont({ family: headlineFont, url: staticFile("fonts/ArchivoBlack-400.woff2"), weight: "400" });
loadFont({ family: bodyFont, url: staticFile("fonts/Poppins-600.woff2"), weight: "600" });
loadFont({ family: bodyFont, url: staticFile("fonts/Poppins-800.woff2"), weight: "800" });

// Rejeki Utama AC brand colours (from the company flyer)
export const C = {
  navy: "#0b2a5b",
  orange: "#f26b1d",
  red: "#d7191f",
  sky: "#2aa7ff",
  green: "#3fae55",
  white: "#ffffff",
};
