/** What the crew is doing, worked out from editor activity. Pure, so the timing is testable. */

export type Mood = "idle" | "sing" | "cheer" | "thanks" | "sleep";

/** `type` is an edit to a document; `win` is a save, a task that finished cleanly or a commit. */
export type Activity = "type" | "win";

export const SING_MS = 3500;
export const CHEER_MS = 1800;
/** How long she holds a gift to her chest. */
export const THANKS_MS = 2400;
/** How long after a cheer she can be clicked into another. */
export const CHEER_REST_MS = 700;
export const SLEEP_AFTER_MS = 3 * 60_000;

export interface Pulse {
  lastActivity: number;
  singUntil: number;
  cheerUntil: number;
  thanksUntil: number;
  /** Whether Claude Code is working. */
  claude: boolean;
}

export function startPulse(now: number): Pulse {
  return { lastActivity: now, singUntil: 0, cheerUntil: -CHEER_REST_MS, thanksUntil: -CHEER_REST_MS, claude: false };
}

export function feed(pulse: Pulse, activity: Activity, now: number): Pulse {
  return activity === "win" ? { ...pulse, lastActivity: now, cheerUntil: now + CHEER_MS } : { ...pulse, lastActivity: now, singUntil: now + SING_MS };
}

/** A gift has reached her. Thanks cut in over everything, a cheer included. */
export function thank(pulse: Pulse, now: number): Pulse {
  return { ...pulse, lastActivity: now, thanksUntil: now + THANKS_MS };
}

/** Claude Code started or stopped working. Either is something happening, so she stays awake for a while after it stops. */
export function accompany(pulse: Pulse, claude: boolean, now: number): Pulse {
  return claude === pulse.claude ? pulse : { ...pulse, claude, lastActivity: now };
}

/** Cheer back at a click. Clicking on through a cheer or her thanks, or right after one, does nothing, so she never flickers between poses. */
export function cheerBack(pulse: Pulse, now: number): Pulse {
  return now < Math.max(pulse.cheerUntil, pulse.thanksUntil) + CHEER_REST_MS ? pulse : feed(pulse, "win", now);
}

/** Thanks for a gift come first, then a cheer cuts in over singing, which she does while you type or Claude works; with nothing happening the crew idles, then falls asleep. */
export function moodAt(pulse: Pulse, now: number): Mood {
  if (now < pulse.thanksUntil) {
    return "thanks";
  }
  if (now < pulse.cheerUntil) {
    return "cheer";
  }
  if (now < pulse.singUntil || pulse.claude) {
    return "sing";
  }
  return now - pulse.lastActivity >= SLEEP_AFTER_MS ? "sleep" : "idle";
}
