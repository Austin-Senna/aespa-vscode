// Next Level era motif (2021): a staircase climbing to the right, one solid
// stepped block. Four equal treads so the steps survive the 7 px folder cutout.
import { polygon } from "../shapes.js";
import type { Glyph } from "../types.js";

const STEPS = 4;
const LEFT = 1;
const RIGHT = 19;
const TOP = 2.5;
const BOTTOM = 18.5;
const run = (RIGHT - LEFT) / STEPS;
const rise = (BOTTOM - TOP) / STEPS;

/** Up the treads from the bottom left, then down the right edge and back along the floor. */
const points: [number, number][] = [[LEFT, BOTTOM]];
for (let i = 0; i < STEPS; i++) {
  points.push([LEFT + i * run, BOTTOM - (i + 1) * rise], [LEFT + (i + 1) * run, BOTTOM - (i + 1) * rise]);
}
points.push([RIGHT, BOTTOM]);

export const GLYPH: Glyph = {
  id: "next-level",
  source: "custom: staircase",
  d: polygon(points),
};
