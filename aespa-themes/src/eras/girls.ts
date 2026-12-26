import { derive } from "../derive.js";

/** The fansite's Girls: a charcoal page so the glitch colours carry it, cyan accents and a full-strength magenta status bar. */
export const girls = derive({
  slug: "girls",
  label: "aespa · Girls",
  title: "Girls",
  year: 2022,
  type: "dark",
  finish: "matte",
  seed: { a: "#17181D", b: "#22E1FF", glow: "#FF2BD6" },
  bg: { h: 277, c: 0.006, l: 0.19 },
  mood: "normal",
  accent: { h: 212, c: 0.142 },
  accent2: { h: 338, c: 0.15 },
  brand: "#ff2bd6",
  hues: {
    keyword: { h: 335, c: 0.14, l: 0.79 },
    storage: { h: 210, c: 0.13, l: 0.83 },
    string: { h: 165, c: 0.13, l: 0.85 },
    number: { h: 75, c: 0.12, l: 0.86 },
    function: { h: 250, c: 0.115, l: 0.78 },
    type: { h: 300, c: 0.13, l: 0.78 },
    property: { h: 250, c: 0.045, l: 0.84 },
    regexp: { h: 110, c: 0.13, l: 0.85 },
  },
});
