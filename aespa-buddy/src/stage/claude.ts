/**
 * What Claude Code's hook writes to its event log, and what that earns. Pure, with the time passed in.
 * The log is one JSON object per line, written by claude-hook/hook.py.
 */
import { WORK_MS, credit, creditWork, type OnStage } from "./earning.js";
import type { ClaudeSession, Membership } from "./membership.js";

export const LOG_VERSION = 1;

/** A prompt was sent, Claude is at work, or it stopped: done, failed, or waiting for you. */
export type ClaudeEventKind = "prompt" | "work" | "rest";

const KINDS: readonly unknown[] = ["prompt", "work", "rest"] satisfies ClaudeEventKind[];

export interface ClaudeEvent {
  /** When it happened, in milliseconds since the epoch. */
  t: number;
  session: string;
  event: ClaudeEventKind;
  /** The folder the session works in. */
  cwd: string;
}

/**
 * A session silent for this long counts as gone: crashed, killed or disconnected.
 * Long enough for a slow tool, such as a test suite, which says nothing until it is done.
 */
export const SESSION_STALE_MS = 10 * 60_000;

/** Read one line of the log. Anything malformed, or from a version this one does not know, is skipped. */
export function parseEvent(line: string): ClaudeEvent | undefined {
  let raw: unknown;
  try {
    raw = JSON.parse(line);
  } catch {
    return undefined;
  }
  if (typeof raw !== "object" || raw === null) {
    return undefined;
  }
  const { v, t, session, event, cwd } = raw as Readonly<Record<string, unknown>>;
  if (v !== LOG_VERSION || !Number.isSafeInteger(t) || typeof session !== "string" || !KINDS.includes(event) || typeof cwd !== "string") {
    return undefined;
  }
  return { t: t as number, session, event: event as ClaudeEventKind, cwd };
}

/** Forget sessions that are gone, so the save does not grow without end. */
function recent(sessions: Membership["sessions"], now: number): Record<string, ClaudeSession> {
  return Object.fromEntries(Object.entries(sessions).filter(([, { lastT }]) => now - lastT <= SESSION_STALE_MS));
}

/**
 * Pay for one event of the log. Every window reads the same log, so each session keeps the time of the last event paid for,
 * and an event no later than that has been paid already. Work is the time between two events of a session that was working after the first.
 */
export function creditEvent(membership: Membership, { t, session, event }: ClaudeEvent, onStage: OnStage, now: number): Membership {
  const before = membership.sessions[session];
  // An event this old may be from a session already forgotten, so there is no telling whether it was paid.
  if ((before && t <= before.lastT) || now - t > SESSION_STALE_MS) {
    return membership;
  }
  const worked = before?.working ? Math.min(t - before.lastT, SESSION_STALE_MS) : 0;
  const banked = Math.min(before?.bankedMs ?? 0, WORK_MS) + worked;
  const heard: ClaudeSession = { lastT: t, working: event !== "rest", bankedMs: banked % WORK_MS };
  const noted = { ...membership, sessions: { ...recent(membership.sessions, now), [session]: heard } };
  const paid = creditWork(noted, Math.floor(banked / WORK_MS), onStage, now);
  return event === "prompt" ? credit(paid, "prompt", onStage, now) : paid;
}

/** The sessions at work, each with the time it was last heard from. */
export type AtWork = ReadonlyMap<string, number>;

export function noteEvent(atWork: AtWork, { t, session, event }: ClaudeEvent): AtWork {
  const next = new Map(atWork);
  if (event === "rest") {
    next.delete(session);
  } else {
    next.set(session, t);
  }
  return next;
}

export function isAtWork(atWork: AtWork, now: number): boolean {
  return [...atWork.values()].some((lastHeard) => now - lastHeard <= SESSION_STALE_MS);
}
