// Savage era motif (2021): three claw slashes raking down to the left. Each
// slash is a lens: pointed at both ends, widest in the middle, slightly bowed.
import { orientCw, polygon, union, type Point } from "../shapes.js";
import type { Glyph } from "../types.js";

const SAMPLES = 16;
const MAX_WIDTH = 3.4;
/** Sideways bow of the centerline at its midpoint, in box units. */
const BOW = 1.2;

function slash(top: Point, bottom: Point): string {
  const dx = bottom[0] - top[0];
  const dy = bottom[1] - top[1];
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len;
  const left: Point[] = [];
  const right: Point[] = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const t = i / SAMPLES;
    const swell = Math.sin(Math.PI * t);
    const cx = top[0] + dx * t + nx * BOW * swell;
    const cy = top[1] + dy * t + ny * BOW * swell;
    const half = (MAX_WIDTH / 2) * swell ** 0.7;
    left.push([cx + nx * half, cy + ny * half]);
    right.push([cx - nx * half, cy - ny * half]);
  }
  return polygon(orientCw([...left, ...right.reverse()]));
}

export const GLYPH: Glyph = {
  id: "savage",
  source: "custom: claw slashes",
  d: union(
    slash([8.2, 1], [1.4, 15.5]),
    slash([13.6, 1.6], [5.4, 19]),
    slash([18.8, 4.2], [11.4, 19]),
  ),
};
