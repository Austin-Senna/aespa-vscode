import { derive } from "../derive.js";

/** Glossy parallel world after dark. Black page, lemon and lime sherbet, mint and bubblegum on the side. */
export const lemonade = derive({
  slug: "lemonade",
  label: "aespa · LEMONADE",
  title: "LEMONADE",
  year: 2026,
  type: "dark",
  finish: "candy",
  seed: { a: "#F7E85A", b: "#F6A9D8", glow: "#A8F0D1" },
  bg: { h: 115, c: 0.012, l: 0.16 },
  mood: "normal",
  accent: { h: 105, c: 0.14, l: 0.92 },
  accent2: { h: 140, c: 0.14, l: 0.86 },
  brand: "#e6da63",
  hues: {
    keyword: { h: 105, c: 0.13, l: 0.92 },
    storage: { h: 139, c: 0.135, l: 0.86 },
    string: { h: 170, c: 0.085, l: 0.9 },
    number: { h: 350, c: 0.1, l: 0.83 },
    function: { h: 139, c: 0.12, l: 0.94 },
    type: { h: 190, c: 0.085, l: 0.83 },
    property: { h: 124, c: 0.05, l: 0.84 },
    regexp: { h: 320, c: 0.1, l: 0.82 },
  },
});
