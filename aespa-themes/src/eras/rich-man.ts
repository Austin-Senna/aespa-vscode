import { derive } from "../derive.js";

/** The guitar pick: deep cobalt-navy body, yellow metal lettering. Cold-storage ice on the side. */
export const richMan = derive({
  slug: "rich-man",
  label: "aespa · Rich Man",
  title: "Rich Man",
  year: 2025,
  type: "dark",
  finish: "matte",
  seed: { a: "#DCE9F2", b: "#E0A33A", glow: "#1A1A1E" },
  bg: { h: 266, c: 0.08, l: 0.17 },
  mood: "vivid",
  accent: { h: 104, c: 0.15, l: 0.9 },
  accent2: { h: 268, c: 0.15, l: 0.72 },
  brand: "#2440c8",
  brandText: "#f2e33a",
  hues: {
    keyword: { h: 103, c: 0.14, l: 0.91 },
    storage: { h: 86, c: 0.13, l: 0.84 },
    string: { h: 210, c: 0.085, l: 0.9 },
    number: { h: 50, c: 0.12, l: 0.82 },
    function: { h: 264, c: 0.085, l: 0.83 },
    type: { h: 198, c: 0.1, l: 0.83 },
    property: { h: 246, c: 0.045, l: 0.84 },
  },
});
