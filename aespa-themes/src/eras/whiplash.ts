import { derive } from "../derive.js";

/**
 * Futuristic runway. The page stays black, white and silver; syntax is mostly
 * ice (steel blue, sky, mint, lavender) with one warm silver for types, all at
 * chroma 0.085 or under so the chrome still leads. Keywords keep the bold.
 */
export const whiplash = derive({
  slug: "whiplash",
  label: "aespa · Whiplash",
  title: "Whiplash",
  year: 2024,
  type: "dark",
  finish: "mono",
  seed: { a: "#000000", b: "#FFFFFF", glow: "#C9CED6" },
  bg: { h: 250, c: 0.008, l: 0.17 },
  mood: "muted",
  accent: "#e8eef5",
  accent2: { h: 245, c: 0.07, l: 0.76 },
  brand: "#c9d6e3",
  hues: {
    keyword: { h: 215, c: 0.035, l: 0.96 },
    storage: { h: 257, c: 0.09, l: 0.775 },
    string: { h: 168, c: 0.075, l: 0.87 },
    number: { h: 300, c: 0.075, l: 0.81 },
    function: { h: 222, c: 0.085, l: 0.83 },
    type: { h: 80, c: 0.045, l: 0.84 },
    property: { h: 236, c: 0.02, l: 0.82 },
    regexp: { h: 340, c: 0.05, l: 0.83 },
  },
  style: { boldKeywords: true },
});
