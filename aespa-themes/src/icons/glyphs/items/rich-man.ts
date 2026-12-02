// Rich Man era motif (2025): the guitar pick from the album art. A rounded
// triangle, point down, with a four-point star punched through it like the
// star printed on the pick. Solid edges so it does not read as a shield.
import { star } from "../shapes.js";
import type { Glyph } from "../types.js";

/** Wide convex top, sides sweeping in to a rounded tip. */
const PICK = "M10 1C15 1 19 2.8 19 6.4C19 10.6 14.6 16.2 11.6 18.4Q10 19.5 8.4 18.4C5.4 16.2 1 10.6 1 6.4C1 2.8 5 1 10 1Z";

export const GLYPH: Glyph = {
  id: "rich-man",
  source: "custom: guitar pick",
  // Even-odd so the star is a hole whatever its winding.
  fillRule: "evenodd",
  d: PICK + star(10, 7.8, 4, 4.6, 1.7),
};
