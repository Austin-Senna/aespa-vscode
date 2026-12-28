/**
 * Fan membership: the streams earned, the level they add up to, and what has been given to whom. How streams are earned is in earning.ts.
 * Pure, with the time passed in, so every rule is testable. The extension is the only one that changes it; the page reads it.
 */
import { starsAt, type CardMinutes } from "./cards.js";
import { GIFTS, GIFT_IDS, type GiftId } from "./gifts.js";

/** Version 2 replaced the wait for coding minutes before a win with a rest for each thing that pays, and added Claude Code and the encore. */
export const MEMBERSHIP_VERSION = 2;

/** Streams a day can earn, not counting what an encore adds. Reached silently. */
export const DAILY_STREAMS = 600;
/** How long an encore lasts from the level or photocard star that set it off. */
export const ENCORE_MS = 15 * 60_000;
const MINUTE_MS = 60_000;
/** Level L needs this many streams times (L - 1) squared. */
const LEVEL_STREAMS = 30;

export interface Shelf {
  /** Keepsakes she has been given. Plain strings, so a gift this version does not know survives a save. */
  owned: readonly string[];
  /** Fan letters she has been sent. */
  letters: number;
}

/** What pays again only after a rest. */
export type Rested = "save" | "command" | "task" | "commit";

/** How much of one Claude Code session has been paid for. Every window reads the same event log, so this is what keeps each event paid once. */
export interface ClaudeSession {
  /** Time of the last event paid for. */
  lastT: number;
  /** Whether it was working after that event, so the time to the next one is work. */
  working: boolean;
  /** Work not yet paid for. */
  bankedMs: number;
}

export interface Membership {
  version: typeof MEMBERSHIP_VERSION;
  /** Lifetime streams. Only rises, and sets the level. */
  earned: number;
  /** Streams spent on gifts. */
  spent: number;
  /** By member. */
  shelves: Readonly<Record<string, Shelf>>;
  minutes: CardMinutes;
  /** The clock minute last counted towards a card, so two windows cannot both count it. */
  lastMinute: number;
  /** What the editor has been paid for that minute, before any encore: nothing yet, an active minute, or a coding one. */
  minuteStreams: number;
  /** When each of these last paid. */
  paidAt: Readonly<Record<Rested, number>>;
  /** The last commit seen. A window in the background can notice it long after another one was paid for it. */
  lastCommit: string;
  /** Claude Code sessions heard from lately. */
  sessions: Readonly<Record<string, ClaudeSession>>;
  /** When the encore ends. */
  encoreUntil: number;
  /** The local day of the last payment, and the streams that count towards its ceiling. */
  day: string;
  today: number;
}

const EMPTY_SHELF: Shelf = { owned: [], letters: 0 };

export function startMembership(): Membership {
  return {
    version: MEMBERSHIP_VERSION,
    earned: 0,
    spent: 0,
    shelves: {},
    minutes: {},
    lastMinute: 0,
    minuteStreams: 0,
    paidAt: { save: 0, command: 0, task: 0, commit: 0 },
    lastCommit: "",
    sessions: {},
    encoreUntil: 0,
    day: "",
    today: 0,
  };
}

export function balance(membership: Membership): number {
  return membership.earned - membership.spent;
}

export function shelfOf(membership: Membership, member: string): Shelf {
  return membership.shelves[member] ?? EMPTY_SHELF;
}

/** Lifetime streams a level needs. */
export function streamsFor(level: number): number {
  return LEVEL_STREAMS * (level - 1) ** 2;
}

export function levelAt(earned: number): number {
  return Math.floor(Math.sqrt(earned / LEVEL_STREAMS)) + 1;
}

/** How far through their level that many streams are, from 0 up to 1. */
export function levelProgress(earned: number): number {
  const level = levelAt(earned);
  const from = streamsFor(level);
  return (earned - from) / (streamsFor(level + 1) - from);
}

/**
 * Minutes left of the encore, rounded up, or 0 with none on.
 * An end further off than an encore lasts means the clock was set back, and is no encore. A minute's grace covers a page whose clock is a little behind the extension's.
 */
export function encoreMinutes({ encoreUntil }: Membership, now: number): number {
  const left = encoreUntil - now;
  return left > 0 && left <= ENCORE_MS + MINUTE_MS ? Math.ceil(Math.min(left, ENCORE_MS) / MINUTE_MS) : 0;
}

/** Whether a gift can be given to a member now, and if not, why. */
export type Standing = "ready" | "owned" | "locked" | "short";

export function standing(membership: Membership, member: string, id: GiftId): Standing {
  const gift = GIFTS[id];
  if (gift.keepsake && shelfOf(membership, member).owned.includes(id)) {
    return "owned";
  }
  if (levelAt(membership.earned) < gift.level) {
    return "locked";
  }
  return balance(membership) < gift.price ? "short" : "ready";
}

/** Give a member a gift. Returns the same object when it is not hers to have yet. */
export function give(membership: Membership, member: string, id: GiftId): Membership {
  if (standing(membership, member, id) !== "ready") {
    return membership;
  }
  const { owned, letters } = shelfOf(membership, member);
  const shelf = GIFTS[id].keepsake ? { owned: [...owned, id], letters } : { owned, letters: letters + 1 };
  return { ...membership, spent: membership.spent + GIFTS[id].price, shelves: { ...membership.shelves, [member]: shelf } };
}

/** What changed between two states, for the page to react to. */
export interface News {
  /** Streams earned. */
  streams: number;
  levelUp: boolean;
  gift?: { id: GiftId; member: string };
  /** A photocard earned, by its stars. */
  card?: { era: string; member: string; stars: number };
}

export function news(before: Membership, after: Membership): News {
  const result: News = { streams: Math.max(0, after.earned - before.earned), levelUp: levelAt(after.earned) > levelAt(before.earned) };
  for (const [member, shelf] of Object.entries(after.shelves)) {
    const had = shelfOf(before, member);
    const id = shelf.letters > had.letters ? "letter" : GIFT_IDS.find((gift) => shelf.owned.includes(gift) && !had.owned.includes(gift));
    if (id) {
      result.gift ??= { id, member };
    }
  }
  for (const [key, minutes] of Object.entries(after.minutes)) {
    const stars = starsAt(minutes);
    if (stars > starsAt(before.minutes[key] ?? 0)) {
      const [era, member] = key.split("/");
      result.card = { era, member, stars };
    }
  }
  return result;
}

type Fields = Readonly<Record<string, unknown>>;

function isFields(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function count(value: unknown): number {
  return Number.isSafeInteger(value) && (value as number) > 0 ? (value as number) : 0;
}

function mapFields<T>(value: unknown, read: (field: unknown) => T): Record<string, T> {
  return Object.fromEntries(Object.entries(isFields(value) ? value : {}).map(([key, field]) => [key, read(field)]));
}

function parseShelf(value: unknown): Shelf {
  const { owned, letters } = isFields(value) ? value : EMPTY_SHELF;
  return { owned: Array.isArray(owned) ? [...new Set(owned.filter((id) => typeof id === "string"))] : [], letters: count(letters) };
}

function parseSession(value: unknown): ClaudeSession {
  const { lastT, working, bankedMs } = isFields(value) ? value : {};
  return { lastT: count(lastT), working: working === true, bankedMs: count(bankedMs) };
}

/** Whether a save was written by a later version of the extension, whose file must be left alone. */
export function isNewerSave(raw: unknown): boolean {
  return isFields(raw) && typeof raw.version === "number" && raw.version > MEMBERSHIP_VERSION;
}

/** Read a save of this version or an earlier one, or return undefined when it is not one. A field that is missing or makes no sense falls back to its start. */
export function parseMembership(raw: unknown): Membership | undefined {
  if (!isFields(raw) || count(raw.version) === 0 || isNewerSave(raw)) {
    return undefined;
  }
  const earned = count(raw.earned);
  const paidAt = isFields(raw.paidAt) ? raw.paidAt : {};
  return {
    version: MEMBERSHIP_VERSION,
    earned,
    spent: Math.min(earned, count(raw.spent)),
    shelves: mapFields(raw.shelves, parseShelf),
    minutes: mapFields(raw.minutes, count),
    lastMinute: count(raw.lastMinute),
    minuteStreams: count(raw.minuteStreams),
    paidAt: { save: count(paidAt.save), command: count(paidAt.command), task: count(paidAt.task), commit: count(paidAt.commit) },
    lastCommit: typeof raw.lastCommit === "string" ? raw.lastCommit : "",
    sessions: mapFields(raw.sessions, parseSession),
    encoreUntil: count(raw.encoreUntil),
    day: typeof raw.day === "string" ? raw.day : "",
    today: Math.min(DAILY_STREAMS, count(raw.today)),
  };
}
