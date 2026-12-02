import { derive } from "../derive.js";

/** The covers: pure black, bling gold blackletter, chrome tin case, safety orange. */
export const dirtyWork = derive({
  slug: "dirty-work",
  label: "aespa · Dirty Work",
  title: "Dirty Work",
  year: 2025,
  type: "dark",
  finish: "grunge",
  seed: { a: "#0B0B0B", b: "#B8924A", glow: "#F04E1E" },
  bg: { h: 80, c: 0.004, l: 0.155, surfaceC: 0.008 },
  mood: "normal",
  accent: { h: 82, c: 0.12, l: 0.76 },
  accent2: { h: 250, c: 0.015, l: 0.78 },
  brand: "#7a3f22",
  brandText: "#e2bd6a",
  hues: {
    keyword: { h: 99, c: 0.125, l: 0.82 },
    storage: { h: 36, c: 0.125, l: 0.79 },
    string: { h: 268, c: 0.035, l: 0.84 },
    number: { h: 68, c: 0.14, l: 0.8 },
    function: { h: 86, c: 0.1, l: 0.91 },
    type: { h: 231, c: 0.05, l: 0.77 },
    property: { h: 92, c: 0.05, l: 0.84 },
  },
});
