import { derive } from "../derive.js";

/** The fansite's Savage: liquid chrome over steel blue. A navy page and status bar, pale ice accents and chrome-ice syntax. */
export const savage = derive({
  slug: "savage",
  label: "aespa · Savage",
  title: "Savage",
  year: 2021,
  type: "dark",
  finish: "chrome",
  seed: { a: "#28425F", b: "#BFD6EA", glow: "#FFFFFF" },
  bg: { h: 252, c: 0.036, l: 0.19 },
  mood: "normal",
  accent: { h: 244, c: 0.037 },
  accent2: { h: 252, c: 0.1, l: 0.74 },
  brand: "#28425f",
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
