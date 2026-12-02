import { derive } from "../derive.js";

/**
 * Femme fatale cinema. A near-black stage with a crimson cast; crimson is spent on
 * keywords and the cursor, gold on calls, and the rest sits in cream, rose and mauve.
 */
export const drama = derive({
  slug: "drama",
  label: "aespa · Drama",
  title: "Drama",
  year: 2023,
  type: "dark",
  finish: "matte",
  seed: { a: "#B3121B", b: "#0B0B10", glow: "#D4AF37" },
  bg: { h: 18, c: 0.022, l: 0.165 },
  mood: "normal",
  accent: { h: 22, c: 0.13, l: 0.7 },
  accent2: "#d4af37",
  brand: "#7d1a22",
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
