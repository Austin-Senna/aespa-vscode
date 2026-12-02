// Girls era motif (2022): a pixel heart with one row knocked sideways, for the
// era's glitch and digital-landscape look. Built from whole rows so the stepped
// edge stays crisp at 16 px.
import { rect, union } from "../shapes.js";
import type { Glyph } from "../types.js";

const CELL = 2.6;
const LEFT = 0.9;
const TOP = 2.2;
/** The row that glitches, and how far it slides right. */
const GLITCH_ROW = 3;
const GLITCH_SHIFT = 1.3;

/** Runs of filled cells per row as [startColumn, length], on a 7-column grid. */
const ROWS: [number, number][][] = [
  [[1, 2], [4, 2]],
  [[0, 7]],
  [[0, 7]],
  [[1, 5]],
  [[2, 3]],
  [[3, 1]],
];

export const GLYPH: Glyph = {
  id: "girls",
  source: "custom: glitched pixel heart",
  d: union(
    ...ROWS.flatMap((runs, row) =>
      runs.map(([start, length]) => rect(LEFT + start * CELL + (row === GLITCH_ROW ? GLITCH_SHIFT : 0), TOP + row * CELL, length * CELL, CELL)),
    ),
  ),
};
