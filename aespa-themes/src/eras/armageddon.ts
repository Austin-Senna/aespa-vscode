import { derive } from "../derive.js";

/**
 * The fansite's Armageddon: a near-black page with pale mint chrome for the accents and
 * the status bar. Syntax keeps the covers' crop-circle green, hot pink and electric blue.
 */
export const armageddon = derive({
  slug: "armageddon",
  label: "aespa · Armageddon",
  title: "Armageddon",
  year: 2024,
  type: "dark",
  finish: "matte",
  seed: { a: "#0B0F10", b: "#CFE6DA", glow: "#FFFFFF" },
  bg: { h: 215, c: 0.004, l: 0.19 },
  mood: "normal",
  accent: { h: 215, c: 0.01, l: 0.92 },
  accent2: { h: 215, c: 0.01, l: 0.92 },
  brand: "#cfe6da",
  hues: {
    keyword: { h: 135, c: 0.135, l: 0.84 },
    storage: { h: 356, c: 0.14, l: 0.79 },
    string: { h: 262, c: 0.03, l: 0.79 },
    number: { h: 258, c: 0.105, l: 0.79 },
    function: { h: 221, c: 0.02, l: 0.95 },
    type: { h: 196, c: 0.09, l: 0.84 },
    property: { h: 240, c: 0.06, l: 0.83 },
    regexp: { h: 330, c: 0.13, l: 0.8 },
  },
});
