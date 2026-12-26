import { derive } from "../derive.js";

/** The fansite's Black Mamba: a deep violet night, an electric violet status bar and a mint glow, with the dreamscape's orchid, gold and rose-gold syntax. */
export const blackMamba = derive({
  slug: "black-mamba",
  label: "aespa · Black Mamba",
  title: "Black Mamba",
  year: 2020,
  type: "dark",
  finish: "chrome",
  seed: { a: "#14082E", b: "#7B2FD0", glow: "#7CFFB0" },
  bg: { h: 292, c: 0.043, l: 0.19 },
  mood: "normal",
  accent: { h: 299, c: 0.15 },
  accent2: { h: 155, c: 0.15 },
  brand: "#7b2fd0",
  hues: {
    keyword: { h: 344, c: 0.14, l: 0.8 },
    storage: { h: 290, c: 0.12, l: 0.78 },
    string: { h: 87, c: 0.1, l: 0.87 },
    number: { h: 45, c: 0.105, l: 0.82 },
    function: { h: 261, c: 0.085, l: 0.83 },
    type: { h: 314, c: 0.095, l: 0.84 },
    property: { h: 261, c: 0.04, l: 0.84 },
    regexp: { h: 15, c: 0.13, l: 0.8 },
  },
});
