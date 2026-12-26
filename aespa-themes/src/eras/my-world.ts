import { derive } from "../derive.js";

/** The fansite's MY WORLD: varsity cream and navy. A cream page, navy accents and status bar, and the spring-field green, pink, sky and lavender for syntax. */
export const myWorld = derive({
  slug: "my-world",
  label: "aespa · MY WORLD",
  title: "MY WORLD",
  year: 2023,
  type: "light",
  finish: "candy",
  seed: { a: "#F8E9BF", b: "#1F3C7D", glow: "#FFFFFF" },
  bg: { h: 91, c: 0.014, l: 0.965 },
  mood: "normal",
  accent: { h: 264, c: 0.116 },
  accent2: { h: 91, c: 0.057 },
  brand: "#1f3c7d",
  hues: {
    keyword: { h: 151, c: 0.14, l: 0.5 },
    storage: { h: 357, c: 0.135, l: 0.53 },
    string: { h: 249, c: 0.125, l: 0.5 },
    number: { h: 55, c: 0.135, l: 0.55 },
    function: { h: 296, c: 0.125, l: 0.48 },
    type: { h: 200, c: 0.085, l: 0.5 },
    property: { h: 292, c: 0.045, l: 0.4 },
  },
});
