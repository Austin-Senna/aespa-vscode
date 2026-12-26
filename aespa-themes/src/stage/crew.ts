/** The drawn crew: which eras have sprites and how their strips animate. No vscode or DOM imports here. */
import sprites from "../../media/stage/sprites.json" with { type: "json" };
import type { Mood } from "./mood.js";

export const FRAME_WIDTH: number = sprites.frameWidth;
export const FRAME_HEIGHT: number = sprites.frameHeight;
export const FRAME_COUNT: number = sprites.frameCount;

export interface Loop {
  /** Frame indexes into the strip, in play order. */
  frames: readonly number[];
  fps: number;
}

export const LOOPS: Readonly<Record<Mood, Loop>> = sprites.states;

/** In-between frames from the first frame of one loop to the first frame of another, keyed `from>to`. */
export const TRANSITIONS: Readonly<Record<string, Loop>> = sprites.transitions;

/** Every transition plays at this speed. */
export const TRANSITION_FPS: number = sprites.transitions["idle>sing"].fps;

/**
 * The frames that carry one mood into another, before the new mood's loop starts.
 * A pair drawn the other way round plays backwards; a pair not drawn at all goes through idle.
 */
export function bridge(from: Mood, to: Mood): readonly number[] {
  if (from === to) {
    return [];
  }
  const forward = TRANSITIONS[`${from}>${to}`];
  if (forward) {
    return forward.frames;
  }
  const backward = TRANSITIONS[`${to}>${from}`];
  if (backward) {
    return [...backward.frames].reverse();
  }
  return from === "idle" || to === "idle" ? [] : [...bridge(from, "idle"), LOOPS.idle.frames[0], ...bridge("idle", to)];
}

/** Era slug to its members, in the order the picker lists them. Every era has a crew. */
export const CREWS: Readonly<Record<string, readonly string[]>> = sprites.eras;

/** The era on stage when the color theme is not an era. */
export const DEFAULT_CREW = "whiplash";

/** Who stands on the stage until someone else is picked. */
export const DEFAULT_MEMBER = "winter";

/** The member on an era's stage: the saved pick when that crew has her, else the default. */
export function stageMember(era: string, saved: unknown): string {
  const members = CREWS[era];
  if (typeof saved === "string" && members.includes(saved)) {
    return saved;
  }
  return members.includes(DEFAULT_MEMBER) ? DEFAULT_MEMBER : members[0];
}

/** The strip frame to show `seconds` into a loop. */
export function frameAt(loop: Loop, seconds: number): number {
  const step = Math.floor(Math.max(0, seconds) * loop.fps);
  return loop.frames[step % loop.frames.length];
}
