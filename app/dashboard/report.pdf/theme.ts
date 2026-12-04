/** The dashboard's typefaces and colours, for the PDF. */
import { join } from "node:path";
import { Font } from "@react-pdf/renderer";

const FONTS = join(process.cwd(), "node_modules", "@fontsource");

Font.register({ family: "Cal Sans", src: join(FONTS, "cal-sans/files/cal-sans-latin-400-normal.woff") });
Font.register({
  family: "Figtree",
  fonts: [
    { src: join(FONTS, "figtree/files/figtree-latin-400-normal.woff"), fontWeight: 400 },
    { src: join(FONTS, "figtree/files/figtree-latin-500-normal.woff"), fontWeight: 500 },
    { src: join(FONTS, "figtree/files/figtree-latin-600-normal.woff"), fontWeight: 600 },
  ],
});
Font.register({
  family: "Geist Mono",
  fonts: [
    { src: join(FONTS, "geist-mono/files/geist-mono-latin-400-normal.woff"), fontWeight: 400 },
    { src: join(FONTS, "geist-mono/files/geist-mono-latin-600-normal.woff"), fontWeight: 600 },
  ],
});
// Wraps only between words: hyphenating would break file paths and identifiers.
Font.registerHyphenationCallback((word) => [word]);

export const color = {
  ink: "#0a0a0a",
  secondary: "#525252",
  muted: "#737373",
  border: "#e8e8e8",
  surface: "#f6f6f6",
  brand: "#0070f3",
  blue: "#358ff3",
  lightBlue: "#96c8ff",
  goodText: "#157f3c",
  goodTint: "#e3f9e9",
  badText: "#c4392d",
  badTint: "#fdeeec",
};
