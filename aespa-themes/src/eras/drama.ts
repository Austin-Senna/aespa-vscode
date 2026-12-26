import { derive } from "../derive.js";

/**
 * The fansite's Drama: searchlights over a midnight-navy stage. Crimson is the accent
 * and the status bar, gold comes second, and syntax sits in cream, rose and mauve.
 */
export const drama = derive({
  slug: "drama",
  label: "aespa · Drama",
  title: "Drama",
  year: 2023,
  type: "dark",
  finish: "matte",
  seed: { a: "#0A1424", b: "#D3222B", glow: "#FFD58A" },
  bg: { h: 259, c: 0.022, l: 0.19 },
  mood: "normal",
  accent: { h: 25, c: 0.15 },
  accent2: { h: 81, c: 0.104 },
  brand: "#d3222b",
  hues: {
    keyword: { h: 33, c: 0.125, l: 0.78 },
    storage: { h: 359, c: 0.08, l: 0.79 },
    string: { h: 88, c: 0.08, l: 0.9 },
    number: { h: 52, c: 0.105, l: 0.84 },
    function: { h: 99, c: 0.1, l: 0.83 },
    type: { h: 317, c: 0.075, l: 0.84 },
    property: { h: 88, c: 0.05, l: 0.84 },
  },
  status: { info: { h: 250, c: 0.07 } },
});
