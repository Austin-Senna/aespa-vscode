import { derive } from "../derive.js";

/** Chrome ice crystals arching over a teal-blue sky and a black reflecting sea. */
export const savage = derive({
  slug: "savage",
  label: "aespa · Savage",
  title: "Savage",
  year: 2021,
  type: "dark",
  finish: "chrome",
  seed: { a: "#3E6E86", b: "#C9DCEB", glow: "#0E1A1F" },
  bg: { h: 226, c: 0.07, l: 0.215 },
  mood: "normal",
  accent: { h: 228, c: 0.06, l: 0.88 },
  accent2: { h: 220, c: 0.12, l: 0.74 },
  brand: "#3f93c4",
  hues: {
    keyword: { h: 202, c: 0.085, l: 0.93 },
    storage: { h: 225, c: 0.13, l: 0.8 },
    string: { h: 172, c: 0.09, l: 0.87 },
    number: { h: 288, c: 0.09, l: 0.81 },
    function: { h: 276, c: 0.025, l: 0.95 },
    type: { h: 188, c: 0.11, l: 0.8 },
    property: { h: 226, c: 0.05, l: 0.84 },
    regexp: { h: 300, c: 0.09, l: 0.8 },
  },
});
