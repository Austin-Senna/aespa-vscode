import { derive } from "../derive.js";

/** Y2K sticker sheet: pastel pink, lavender, baby blue, butter yellow, and the chocolate fur. Light. */
export const kissNTell = derive({
  slug: "kiss-n-tell",
  label: "aespa · KISS N TELL",
  title: "KISS N TELL",
  year: 2026,
  type: "light",
  finish: "candy",
  seed: { a: "#F4A6CF", b: "#C8B6F0", glow: "#4A2A20" },
  bg: { h: 350, c: 0.03, l: 0.97 },
  mood: "normal",
  accent: { h: 352, c: 0.15, l: 0.56 },
  accent2: { h: 235, c: 0.1, l: 0.55 },
  brand: "#f4a6cf",
  brandText: "#4a2a20",
  hues: {
    keyword: { h: 351, c: 0.14, l: 0.53 },
    storage: { h: 305, c: 0.125, l: 0.51 },
    string: { h: 245, c: 0.11, l: 0.51 },
    number: { h: 45, c: 0.1, l: 0.45 },
    function: { h: 277, c: 0.125, l: 0.46 },
    type: { h: 210, c: 0.085, l: 0.47 },
    property: { h: 284, c: 0.04, l: 0.4 },
    regexp: { h: 330, c: 0.13, l: 0.5 },
  },
});
