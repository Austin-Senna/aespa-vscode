/**
 * Fan membership: the streams coding earns, the level they add up to, and what has been given to whom.
 * Pure, with the time passed in, so every rule is testable. The extension is the only one that changes it; the page reads it.
 */
import { addCardMinute, starsAt, type CardMinutes } from "./cards.js";
import { GIFTS, GIFT_IDS, type GiftId } from "./gifts.js";
import { clockMinute } from "./minute.js";

export const MEMBERSHIP_VERSION = 1;

export const MINUTE_STREAMS = 2;
export const WIN_STREAMS = 5;
/** Coding minutes needed since the last paid win before another one pays. */
export const WIN_MINUTES = 3;
/** Streams a day can earn. Reached silently. */
export const DAILY_STREAMS = 360;
/** Level L needs this many streams times (L - 1) squared. */
const LEVEL_STREAMS = 30;

export interface Shelf {
  /** Keepsakes she has been given. Plain strings, so a gift this version does not know survives a save. */
  owned: readonly string[];
  /** Fan letters she has been sent. */
  letters: number;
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
  /** The clock minute last paid, so two windows cannot both be paid for it. */
  lastMinute: number;
  /** Coding minutes since the last paid win, up to WIN_MINUTES. */
  minutesSinceWin: number;
  /** The local day of the last payment, and the streams earned on it. */
  day: string;
  today: number;
}

const EMPTY_SHELF: Shelf = { owned: [], letters: 0 };

export function startMembership(): Membership {
  return { version: MEMBERSHIP_VERSION, earned: 0, spent: 0, shelves: {}, minutes: {}, lastMinute: 0, minutesSinceWin: 0, day: "", today: 0 };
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

function localDay(now: number): string {
  const date = new Date(now);
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

/** Add streams, up to what is left of the day's ceiling. */
function pay(membership: Membership, streams: number, now: number): Membership {
  const day = localDay(now);
  const today = day === membership.day ? membership.today : 0;
  const paid = Math.min(streams, DAILY_STREAMS - today);
  return { ...membership, earned: membership.earned + paid, day, today: today + paid };
}

/**
 * Pay for a coding minute, once per clock minute, and count it towards the card of whoever was on stage.
 * Any minute other than the last one paid counts, so a clock set back does not stop the earning.
 * Past the day's ceiling a minute pays no streams but still counts towards her card.
 */
export function creditMinute(membership: Membership, era: string, member: string, now: number): Membership {
  const lastMinute = clockMinute(now);
  if (lastMinute === membership.lastMinute) {
    return membership;
  }
  return {
    ...pay(membership, MINUTE_STREAMS, now),
    minutes: addCardMinute(membership.minutes, era, member),
    lastMinute,
    minutesSinceWin: Math.min(WIN_MINUTES, membership.minutesSinceWin + 1),
  };
}

/** Pay for a save or a clean task run, if enough coding came before it. A save loop is paid once. */
export function creditWin(membership: Membership, now: number): Membership {
  if (membership.minutesSinceWin < WIN_MINUTES) {
    return membership;
  }
  const paid = pay(membership, WIN_STREAMS, now);
  return paid.earned === membership.earned ? membership : { ...paid, minutesSinceWin: 0 };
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

/** Whether a save was written by a later version of the extension, whose file must be left alone. */
export function isNewerSave(raw: unknown): boolean {
  return isFields(raw) && typeof raw.version === "number" && raw.version > MEMBERSHIP_VERSION;
}

/** Read a save, or return undefined when it is not one. A field that makes no sense falls back to its start. */
export function parseMembership(raw: unknown): Membership | undefined {
  if (!isFields(raw) || raw.version !== MEMBERSHIP_VERSION) {
    return undefined;
  }
  const earned = count(raw.earned);
  return {
    version: MEMBERSHIP_VERSION,
    earned,
    spent: Math.min(earned, count(raw.spent)),
    shelves: mapFields(raw.shelves, parseShelf),
    minutes: mapFields(raw.minutes, count),
    lastMinute: count(raw.lastMinute),
    minutesSinceWin: Math.min(WIN_MINUTES, count(raw.minutesSinceWin)),
    day: typeof raw.day === "string" ? raw.day : "",
    today: Math.min(DAILY_STREAMS, count(raw.today)),
  };
}
