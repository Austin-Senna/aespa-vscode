import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { followLines } from "../src/extension/claudeLog.js";
import { LOG_VERSION, SESSION_STALE_MS, creditEvent, isAtWork, noteEvent, parseEvent, type AtWork, type ClaudeEvent } from "../src/stage/claude.js";
import { HOOK_COMMAND, HOOK_EVENTS, hookState, isClaudeSettings, withHooks, withoutHooks, type ClaudeSettings } from "../src/stage/claudeHooks.js";
import { STREAMS, WORK_MS } from "../src/stage/earning.js";
import { startMembership, type Membership } from "../src/stage/membership.js";

const MINUTE = 60_000;
const NOON = new Date(2026, 5, 10, 12).getTime();
const WINTER = { crew: "drama", member: "winter" };

const event = (fields: Partial<ClaudeEvent> = {}): ClaudeEvent => ({ t: NOON, session: "s1", event: "work", cwd: "/work", ...fields });
/** Pay for events as one window reading the log does, each as it happens. */
const read = (membership: Membership, ...events: ClaudeEvent[]) => events.reduce((state, next) => creditEvent(state, next, WINTER, next.t), membership);

describe("Claude Code's event log", () => {
  it("reads the lines the hook writes, and skips anything else", () => {
    const line = (fields: object = {}) => JSON.stringify({ v: LOG_VERSION, ...event(), ...fields });
    expect(parseEvent(line())).toEqual(event());
    expect(parseEvent(line({ more: 1 }))).toEqual(event());
    for (const bad of ["nope", "null", "[]", line({ v: 2 }), line({ t: "now" }), line({ event: "dance" }), line({ session: 4 }), line({ cwd: undefined })]) {
      expect(parseEvent(bad), bad).toBeUndefined();
    }
  });

  it("knows which sessions are at work, until they rest or go silent", () => {
    const after = (...events: ClaudeEvent[]) => events.reduce<AtWork>(noteEvent, new Map());
    expect(isAtWork(after(), NOON)).toBe(false);
    expect(isAtWork(after(event({ event: "prompt" })), NOON)).toBe(true);
    expect(isAtWork(after(event(), event({ event: "rest" })), NOON)).toBe(false);
    expect(isAtWork(after(event(), event({ session: "s2" }), event({ event: "rest" })), NOON)).toBe(true);
    expect(isAtWork(after(event()), NOON + SESSION_STALE_MS)).toBe(true);
    expect(isAtWork(after(event()), NOON + SESSION_STALE_MS + 1)).toBe(false);
  });
});

describe("paying for Claude Code", () => {
  it("pays for a prompt once, however many windows read it", () => {
    const one = creditEvent(startMembership(), event({ event: "prompt" }), WINTER, NOON);
    expect(one.earned).toBe(STREAMS.prompt);
    expect(creditEvent(one, event({ event: "prompt" }), WINTER, NOON + 500)).toBe(one);
    expect(creditEvent(one, event({ event: "prompt", t: NOON - 1 }), WINTER, NOON + 500)).toBe(one);
  });

  it("pays a stream for every 30 seconds of work, and banks the rest of it", () => {
    const membership = read(startMembership(), event({ event: "prompt" }), event({ t: NOON + 65_000 }), event({ t: NOON + 110_000 }));
    expect(WORK_MS).toBe(30_000);
    expect(membership.earned).toBe(STREAMS.prompt + 3);
    expect(membership.sessions.s1).toEqual({ lastT: NOON + 110_000, working: true, bankedMs: 20_000 });
    expect(read(membership, event({ event: "rest", t: NOON + 120_000 })).earned).toBe(STREAMS.prompt + 4);
  });

  it("adds up short spells, and pays each session for its own", () => {
    const steps = Array.from({ length: 13 }, (_, i) => event({ t: NOON + i * 5000 }));
    expect(read(startMembership(), ...steps).earned).toBe(2);
    const both = steps.flatMap((step) => [step, { ...step, session: "s2" }]);
    expect(read(startMembership(), ...both).earned).toBe(4);
  });

  it("pays nothing for the time it waits for you", () => {
    const membership = read(startMembership(), event({ event: "rest" }), event({ t: NOON + 5 * MINUTE }), event({ event: "rest", t: NOON + 5 * MINUTE + 1 }), event({ event: "prompt", t: NOON + 9 * MINUTE }));
    expect(membership.earned).toBe(STREAMS.prompt);
  });

  it("pays a silence for as long as a session can be silent, and no longer", () => {
    expect(read(startMembership(), event(), event({ t: NOON + 8 * 60 * MINUTE })).earned).toBe(SESSION_STALE_MS / WORK_MS);
  });

  it("forgets sessions that are gone, and skips events too old to tell whether they were paid", () => {
    const both = read(startMembership(), event(), event({ session: "s2", t: NOON + 1 }));
    expect(Object.keys(both.sessions)).toEqual(["s1", "s2"]);
    const later = NOON + SESSION_STALE_MS + MINUTE;
    const after = read(both, event({ session: "s3", t: later }));
    expect(Object.keys(after.sessions)).toEqual(["s3"]);
    expect(creditEvent(after, event({ event: "prompt", t: NOON + 2 }), WINTER, later)).toBe(after);
  });
});

describe("Claude Code's settings", () => {
  const digimon = { hooks: [{ type: "command", command: 'python3 -I -S "$HOME/.claude/digimon/hook.py"', async: true }] };
  const bell = { matcher: "Bash", hooks: [{ type: "command", command: "afplay bell.aiff" }], note: "mine" };
  const theirs: ClaudeSettings = { model: "opus", hooks: { Stop: [digimon, bell], PreCompact: [bell], SessionStart: [] }, theme: "dark" };

  it("gains one background hook for each event, after what is there", () => {
    const settings = withHooks(theirs);
    for (const name of HOOK_EVENTS) {
      expect(settings.hooks![name].at(-1), name).toEqual({ hooks: [{ type: "command", command: HOOK_COMMAND, async: true }] });
    }
    expect(settings.hooks!.Stop.slice(0, 2)).toEqual([digimon, bell]);
    expect(settings).toMatchObject({ model: "opus", theme: "dark", hooks: { PreCompact: [bell], SessionStart: [] } });
    expect(hookState(settings)).toBe("connected");
    expect(withHooks(settings)).toEqual(settings);
  });

  it("loses exactly those again", () => {
    expect(withoutHooks(withHooks(theirs))).toEqual(theirs);
    expect(JSON.stringify(withoutHooks(withHooks(theirs)))).toBe(JSON.stringify(theirs));
    expect(withoutHooks(withHooks({ model: "opus" }))).toEqual({ model: "opus" });
    expect(withoutHooks(theirs)).toBe(theirs);
  });

  it("takes ours out of a group shared with another hook, and replaces an old command", () => {
    const old = { type: "command", command: 'python3 "$HOME/.claude/aespa-buddy/hook.py"' };
    const mixed: ClaudeSettings = { hooks: { Stop: [{ matcher: "", hooks: [old, bell.hooks[0]] }] } };
    expect(hookState(mixed)).toBe("outdated");
    expect(withoutHooks(mixed)).toEqual({ hooks: { Stop: [{ matcher: "", hooks: [bell.hooks[0]] }] } });
    expect(hookState(withHooks(mixed))).toBe("connected");
  });

  it("does not take Digimon Buddy's hooks for its own", () => {
    expect(hookState({ hooks: { Stop: [digimon] } })).toBe("missing");
    expect(hookState({})).toBe("missing");
  });

  it("refuses hooks laid out in a way it does not know", () => {
    for (const good of [{}, theirs, { hooks: {} }]) {
      expect(isClaudeSettings(good)).toBe(true);
    }
    for (const bad of [null, [], "x", { hooks: [] }, { hooks: { Stop: {} } }, { hooks: { Stop: ["x"] } }, { hooks: { Stop: [{ hooks: "x" }] } }]) {
      expect(isClaudeSettings(bad), JSON.stringify(bad)).toBe(false);
    }
  });
});

describe("following the log", () => {
  let folder: string;
  let file: string;
  let lines: string[];
  let following: { dispose(): void } | undefined;
  const follow = () => {
    following = followLines(file, (line) => lines.push(line));
  };
  const poll = () => vi.advanceTimersByTime(500);

  beforeEach(() => {
    vi.useFakeTimers();
    folder = mkdtempSync(join(tmpdir(), "aespa-log-"));
    file = join(folder, "events.jsonl");
    lines = [];
  });
  afterEach(() => {
    following?.dispose();
    vi.useRealTimers();
    rmSync(folder, { recursive: true });
  });

  it("skips what was there and reads what is added, whole lines at a time", () => {
    writeFileSync(file, "old\n");
    follow();
    appendFileSync(file, "a\nb\nhal");
    poll();
    expect(lines).toEqual(["a", "b"]);
    appendFileSync(file, "f \u00e6\n");
    poll();
    expect(lines).toEqual(["a", "b", "half \u00e6"]);
  });

  it("picks up a log that is not there yet, and the new one when it is replaced", () => {
    follow();
    poll();
    writeFileSync(file, "first\n");
    poll();
    renameSync(file, `${file}.1`);
    writeFileSync(file, "second, in a new file\n");
    poll();
    expect(lines).toEqual(["first", "second, in a new file"]);
  });

  it("stops when told to", () => {
    writeFileSync(file, "");
    follow();
    following!.dispose();
    appendFileSync(file, "a\n");
    poll();
    expect(lines).toEqual([]);
  });
});

const PYTHONS = ["python3", "/usr/bin/python3"].filter((python) => spawnSync(python, ["--version"]).status === 0);

describe.skipIf(PYTHONS.length === 0)("the hook script", () => {
  const script = resolve(import.meta.dirname, "../claude-hook/hook.py");
  let home: string;
  let log: string;
  beforeEach(() => {
    home = mkdtempSync(join(tmpdir(), "aespa-home-"));
    log = join(home, ".claude", "aespa-buddy", "events.jsonl");
  });
  afterEach(() => rmSync(home, { recursive: true }));

  /** Run it with the flags the installed command has. */
  const hook = (input: string, python = PYTHONS[0]) => execFileSync(python, ["-I", "-S", script], { input, env: { ...process.env, HOME: home }, encoding: "utf8", stdio: "pipe" });
  const payload = (name: string, more: object = {}) => JSON.stringify({ hook_event_name: name, session_id: "s1", cwd: "/work", prompt: "secret", tool_name: "Bash", tool_input: { command: "secret" }, ...more });
  const written = () => readFileSync(log, "utf8").trim().split("\n").map(parseEvent);

  it("writes an event this extension reads for every hook it is registered for, and nothing else about them", () => {
    for (const name of HOOK_EVENTS) {
      expect(hook(payload(name, { notification_type: "permission_prompt" }))).toBe("");
    }
    expect(written().map((entry) => entry?.event)).toEqual(["prompt", "work", "work", "work", "rest", "rest", "rest", "rest"]);
    expect(written()[0]).toMatchObject({ session: "s1", cwd: "/work" });
    expect(readFileSync(log, "utf8")).not.toMatch(/secret|Bash/);
    expect(statSync(log).mode & 0o777).toBe(0o600);
  });

  it("notes a notification only when Claude is waiting, and never fails", () => {
    for (const input of ["not json", "[]", "", payload("Notification", { notification_type: "auth_success" }), payload("PreCompact")]) {
      expect(hook(input), input).toBe("");
    }
    expect(() => statSync(log)).toThrow();
  });

  it("starts a new log when the old one is full", () => {
    mkdirSync(join(home, ".claude", "aespa-buddy"), { recursive: true });
    writeFileSync(log, "x".repeat(256 * 1024));
    hook(payload("Stop"));
    expect(statSync(`${log}.1`).size).toBe(256 * 1024);
    expect(written()).toHaveLength(1);
  });

  it.each(PYTHONS)("runs under %s", (python) => {
    hook(payload("Stop"), python);
    expect(written()[0]?.event).toBe("rest");
  });
});
