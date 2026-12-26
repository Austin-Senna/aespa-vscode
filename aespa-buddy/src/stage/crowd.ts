/** The fans along the front of the stage: how many came, where they stand and how they move. No vscode or DOM imports here. */
import type { Mood } from "./mood.js";
import { FAN_HEIGHT, FAN_WIDTH, type Light } from "./pixels.js";

/** The crowd is drawn this many times a second, not every frame. */
export const CROWD_FPS = 6;

/** View pixels per drawn pixel: a few fans stand close up, and a full front row further back. */
const CLOSE_UP = 5;
const FULL_ROW = 2;
const SMALLEST = 1;
/** Drawn pixels from one fan to the next, so nobody's lightstick covers another in the row. */
const PITCH = 16;
/** Drawn pixels each row stands above the one in front, so its lightsticks show over their heads. */
const RISE = 11;
/** Each row is this much smaller than the one in front. */
const RECEDE = 0.88;
/** In a low room the front row stands this many drawn pixels below the edge, to be seen larger. */
const SUNK = 9;
/** The most a fan leaves the ground, in drawn pixels. */
const HIGHEST_JUMP = 5;

/** Fans at a level: three on day one, then two more each level, without end. */
export function fansAt(level: number): number {
  return 2 * level + 1;
}

export interface Spot {
  /** Left edge and top edge, in view pixels. */
  x: number;
  y: number;
  /** View pixels per drawn pixel. */
  scale: number;
  /** 0 is the front row. */
  row: number;
}

/** Sizes go in half pixels, which are whole device pixels on a sharp screen. */
function toHalf(size: number): number {
  return Math.max(SMALLEST, Math.floor(size * 2) / 2);
}

/** How far from the middle the nth fan of a row stands, in places: alternating sides, and half a place over in every other row. */
function place(n: number, row: number): number {
  const side = n % 2 ? -1 : 1;
  return row % 2 ? side * (Math.floor(n / 2) + 0.5) : side * Math.ceil(n / 2);
}

/**
 * Where the fans stand in a room that size, in the order they came: the front row fills from the middle out, then rows form behind it.
 * Whoever no longer fits is left out.
 */
export function seatFans(fans: number, width: number, height: number): readonly Spot[] {
  const front = toHalf(Math.min(height / (FAN_HEIGHT + HIGHEST_JUMP - SUNK), CLOSE_UP, Math.max(FULL_ROW, width / (fans * PITCH))));
  const spots: Spot[] = [];
  let ground = Math.max(height, (FAN_HEIGHT + HIGHEST_JUMP) * front);
  for (let row = 0; spots.length < fans; row++) {
    const scale = toHalf(front * RECEDE ** row);
    if (row > 0 && ground < (FAN_HEIGHT + HIGHEST_JUMP) * scale) {
      break;
    }
    const pitch = PITCH * scale;
    const places = Math.max(1, Math.floor((width - FAN_WIDTH * scale) / pitch) + 1);
    // An even row is centred on a place and an odd one on a gap, so each takes the count that leaves it balanced.
    const seats = row % 2 === places % 2 ? places - 1 : places;
    for (let n = 0; n < seats && spots.length < fans; n++) {
      spots.push({ x: (width - FAN_WIDTH * scale) / 2 + place(n, row) * pitch, y: ground - FAN_HEIGHT * scale, scale, row });
    }
    ground -= RISE * scale;
  }
  return spots;
}

export interface Pose {
  /** Drawn pixels the top leans, left or right. */
  lean: -1 | 0 | 1;
  /** Drawn pixels off the ground. */
  lift: number;
  light: Light;
}

const SWAY = [0, 1, 1, 0, -1, -1] as const;
const BEAT = [0, 2, 1] as const;
const JUMP = [0, 3, HIGHEST_JUMP, 3] as const;

/**
 * How one fan stands at a step of the crowd's clock: swaying together, on the beat, jumping, or still with the light down.
 * In an encore they keep to the beat with their lights up, even while she only idles.
 */
export function crowdPose(mood: Mood, fan: number, step: number, encore = false): Pose {
  if (encore && (mood === "idle" || mood === "sing")) {
    return { lean: SWAY[step % SWAY.length], lift: BEAT[step % BEAT.length], light: "bright" };
  }
  switch (mood) {
    case "idle":
      return { lean: SWAY[Math.floor(step / 2) % SWAY.length], lift: 0, light: "rest" };
    case "sing": {
      const lift = BEAT[step % BEAT.length];
      return { lean: SWAY[step % SWAY.length], lift, light: lift > 0 ? "bright" : "rest" };
    }
    case "cheer":
    case "thanks":
      return { lean: 0, lift: JUMP[(step + fan) % JUMP.length], light: "bright" };
    case "sleep":
      return { lean: 0, lift: 0, light: "dim" };
  }
}
