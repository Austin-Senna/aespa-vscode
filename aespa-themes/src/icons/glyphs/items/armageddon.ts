// Armageddon era motif (2024): a crop-circle formation, after the field
// imagery the theme's green comes from. One large ring with a core, and a
// tail of two shrinking discs running off to the top right. An original
// formation, not the album emblem.
import { circle, ring, union } from "../shapes.js";
import type { Glyph } from "../types.js";

export const GLYPH: Glyph = {
  id: "armageddon",
  source: "custom: crop circle",
  d: union(
    ring(8, 12, 7, 4.6),
    circle(8, 12, 2.2),
    circle(15.4, 4.8, 2.5),
    circle(18.4, 1.7, 1.3),
  ),
};
