/** Whether the current clock minute has seen real coding. Pure, so the counting is testable. */

const MINUTE_MS = 60_000;

/** Distinct edits that make a clock minute a coding minute. */
export const MINUTE_EDITS = 5;

export interface Minute {
  /** Clock minute since the epoch. */
  clock: number;
  /** The different edits seen in it, each as the text it inserted. A deletion is the empty string. */
  edits: readonly string[];
}

export function clockMinute(now: number): number {
  return Math.floor(now / MINUTE_MS);
}

/**
 * Note an edit by the text it inserted. An edit already seen this minute adds nothing, so a held key
 * or a paste loop stays at one. Returns the same object when nothing was added.
 */
export function noteEdit(minute: Minute | undefined, inserted: string, now: number): Minute {
  const clock = clockMinute(now);
  if (minute?.clock !== clock) {
    return { clock, edits: [inserted] };
  }
  return isCodingMinute(minute) || minute.edits.includes(inserted) ? minute : { clock, edits: [...minute.edits, inserted] };
}

export function isCodingMinute(minute: Minute): boolean {
  return minute.edits.length >= MINUTE_EDITS;
}
