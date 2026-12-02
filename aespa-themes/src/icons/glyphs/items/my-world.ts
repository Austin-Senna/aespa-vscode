// MY WORLD era motif (2023): a chili pepper, for the title track "Spicy". A
// curved body tapering from a broad shoulder to a point, with a short bent stem.
import { stroke, union, type Point } from "../shapes.js";
import type { Glyph } from "../types.js";

const SAMPLES = 72;
/** Quadratic curve for the body's centerline: shoulder, control point, tip. */
const SHOULDER: Point = [13.6, 6.6];
const CONTROL: Point = [13.4, 15.4];
const TIP: Point = [2.2, 17.6];
const SHOULDER_WIDTH = 7;
const TIP_WIDTH = 0.8;

function body(): string {
  const parts: string[] = [];
  let prev = SHOULDER;
  for (let i = 1; i <= SAMPLES; i++) {
    const t = i / SAMPLES;
    const u = 1 - t;
    const next: Point = [u * u * SHOULDER[0] + 2 * u * t * CONTROL[0] + t * t * TIP[0], u * u * SHOULDER[1] + 2 * u * t * CONTROL[1] + t * t * TIP[1]];
    // Hold the width through the shoulder, then taper to the tip.
    const width = TIP_WIDTH + (SHOULDER_WIDTH - TIP_WIDTH) * (1 - t ** 1.6);
    parts.push(stroke([prev, next], width));
    prev = next;
  }
  return parts.join("");
}

export const GLYPH: Glyph = {
  id: "my-world",
  source: "custom: chili pepper",
  d: union(body(), stroke([[13.8, 4.4], [15.2, 2.6], [17.6, 1.8]], 1.9)),
};
