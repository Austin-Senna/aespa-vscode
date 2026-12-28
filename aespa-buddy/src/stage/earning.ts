/**
 * What earns streams: your own work in the editor, and Claude Code's.
 * Pure, with the time passed in. Whatever was paid is noted in the membership, which every window shares, so nothing is paid twice.
 */
import { addCardMinutes } from "./cards.js";
import { DAILY_STREAMS, ENCORE_MS, encoreMinutes, news, type Membership, type Rested } from "./membership.js";
import { clockMinute } from "./minute.js";

/**
 * Something you did. `coding` is a clock minute of real edits and `active` one of any editor activity at all;
 * `command` is a command run in a terminal, `task` a clean task run and `prompt` a prompt sent to Claude Code.
 */
export type Deed = "coding" | "active" | "prompt" | Rested;

/** What each pays. */
export const STREAMS: Readonly<Record<Deed, number>> = { coding: 2, active: 1, save: 1, command: 1, task: 3, commit: 5, prompt: 2 };

/** How long until the same thing pays again. The two kinds of minute go by the clock minute instead, and a prompt by Claude's event log. */
export const REST_MS: Readonly<Record<Rested, number>> = { save: 30_000, command: 10_000, task: 60_000, commit: 60_000 };

/** Claude Code working for this long pays one stream. */
export const WORK_MS = 30_000;
const WORK_STREAMS = 1;

/** Who is on stage, whose card the time counts towards. */
export interface OnStage {
  crew: string;
  member: string;
}

function localDay(now: number): string {
  const date = new Date(now);
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

/** Add streams, up to what is left of the day's ceiling. An encore pays them once more on top, whatever the ceiling. */
function pay(membership: Membership, streams: number, now: number): Membership {
  const day = localDay(now);
  const today = day === membership.day ? membership.today : 0;
  const counted = Math.min(streams, DAILY_STREAMS - today);
  const paid = counted + (encoreMinutes(membership, now) > 0 ? streams : 0);
  return paid > 0 ? { ...membership, earned: membership.earned + paid, day, today: today + counted } : membership;
}

/** Start the encore, or start it over, when a change brought a level or a photocard star. */
function celebrate(before: Membership, after: Membership, now: number): Membership {
  const { levelUp, card } = news(before, after);
  return levelUp || card ? { ...after, encoreUntil: now + ENCORE_MS } : after;
}

/**
 * Count the clock minutes from one to another towards the card of whoever is on stage, leaving out what was counted already.
 * A last minute later than these means the clock was set back, which does not stop the counting.
 */
function countMinutes(membership: Membership, { crew, member }: OnStage, from: number, to: number): Membership {
  const { lastMinute, minutes } = membership;
  const first = lastMinute >= from && lastMinute <= to ? lastMinute + 1 : from;
  return first > to ? membership : { ...membership, minutes: addCardMinutes(minutes, crew, member, to - first + 1), lastMinute: to, minuteStreams: 0 };
}

/**
 * Pay for a minute at the editor, once per clock minute. One that turns into a coding minute after it paid as an active one gets the difference.
 * Past the day's ceiling it pays nothing but still counts towards her card.
 */
function creditMinute(membership: Membership, deed: "coding" | "active", onStage: OnStage, now: number): Membership {
  const minute = clockMinute(now);
  const counted = countMinutes(membership, onStage, minute, minute);
  const due = STREAMS[deed] - counted.minuteStreams;
  return due > 0 ? { ...pay(counted, due, now), minuteStreams: STREAMS[deed] } : membership;
}

/** Pay for something that has to rest before it pays again. */
function creditRested(membership: Membership, deed: Rested, now: number): Membership {
  const since = now - membership.paidAt[deed];
  if (since >= 0 && since < REST_MS[deed]) {
    return membership;
  }
  const paid = pay(membership, STREAMS[deed], now);
  return paid === membership ? membership : { ...paid, paidAt: { ...paid.paidAt, [deed]: now } };
}

/** Pay for something you did. Returns the same object when it is not due anything. */
export function credit(membership: Membership, deed: Deed, onStage: OnStage, now: number): Membership {
  const paid =
    deed === "coding" || deed === "active" ? creditMinute(membership, deed, onStage, now) : deed === "prompt" ? pay(membership, STREAMS.prompt, now) : creditRested(membership, deed, now);
  return celebrate(membership, paid, now);
}

/** Pay for a commit, unless it was seen before. */
export function creditCommit(membership: Membership, hash: string, onStage: OnStage, now: number): Membership {
  return hash === membership.lastCommit ? membership : { ...credit(membership, "commit", onStage, now), lastCommit: hash };
}

/** Pay for that many spells of Claude Code working, the last of them ending now, and count the minutes they ended in towards her card. */
export function creditWork(membership: Membership, spells: number, onStage: OnStage, now: number): Membership {
  if (spells === 0) {
    return membership;
  }
  let paid = membership;
  for (let spell = 0; spell < spells; spell++) {
    // One at a time, so an encore one of them starts already doubles the next.
    paid = celebrate(paid, pay(paid, WORK_STREAMS, now), now);
  }
  return celebrate(paid, countMinutes(paid, onStage, clockMinute(now - (spells - 1) * WORK_MS), clockMinute(now)), now);
}
