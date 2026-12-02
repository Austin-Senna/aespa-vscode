// Drama era motif (2023): a film clapperboard, for the era's cinema concept.
// A solid slate with a hinged striped arm tilted open above it.
import { polygon, rect, roundRect, transform, union } from "../shapes.js";
import type { Glyph } from "../types.js";

const ARM_X = 1.5;
const ARM_Y = 3.6;
const ARM_W = 17;
const ARM_H = 3.8;
/** How far the arm is lifted, pivoting on its bottom-left corner. */
const ARM_TILT = -11;
const STRIPE_W = 2.6;
const STRIPE_LEAN = 2.2;

/** Slanted stripes cut out of the arm, evenly spaced along it. */
const stripes = [3.6, 8.8, 14].map((x) =>
  polygon(
    [
      [ARM_X + x + STRIPE_LEAN, ARM_Y],
      [ARM_X + x + STRIPE_LEAN + STRIPE_W, ARM_Y],
      [ARM_X + x + STRIPE_W, ARM_Y + ARM_H],
      [ARM_X + x, ARM_Y + ARM_H],
    ],
    { hole: true },
  ),
);

export const GLYPH: Glyph = {
  id: "drama",
  source: "custom: clapperboard",
  d: union(
    roundRect(1.5, 8.6, 17, 10, 1.4),
    transform(union(rect(ARM_X, ARM_Y, ARM_W, ARM_H), ...stripes), { rotate: ARM_TILT, around: [ARM_X, ARM_Y + ARM_H] }),
  ),
};
