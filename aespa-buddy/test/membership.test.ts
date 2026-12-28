import { chmodSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openStageStore } from "../src/extension/stageStore.js";
import { CARDS, CARD_COUNT, cardMinutes, cardsEarned, starProgress, starsAt } from "../src/stage/cards.js";
import { creditEvent } from "../src/stage/claude.js";
import { CREWS } from "../src/stage/crew.js";
import { GIFTS, GIFT_IDS, isGiftId } from "../src/stage/gifts.js";
import { REST_MS, STREAMS, credit, creditCommit, creditWork, type Deed } from "../src/stage/earning.js";
import {
  DAILY_STREAMS,
  ENCORE_MS,
  MEMBERSHIP_VERSION,
  balance,
  encoreMinutes,
  give,
  isNewerSave,
  levelAt,
  levelProgress,
  news,
  parseMembership,
  shelfOf,
  standing,
  startMembership,
  streamsFor,
  type Membership,
  type Rested,
} from "../src/stage/membership.js";
import { MINUTE_EDITS, clockMinute, isCodingMinute, noteEdit, type Minute } from "../src/stage/minute.js";

const MINUTE = 60_000;
/** Noon, local time, so a test only crosses midnight when it means to. */
const NOON = new Date(2026, 5, 10, 12, 0, 0).getTime();

const fan = (fields: Partial<Membership>): Membership => ({ ...startMembership(), ...fields });

const WINTER = { crew: "drama", member: "winter" };
const KARINA = { crew: "drama", member: "karina" };

const earn = (membership: Membership, deed: Deed, now = NOON) => credit(membership, deed, WINTER, now);
/** The local day at noon, as a payment writes it. */
const TODAY = earn(startMembership(), "coding").day;
/** Someone who has reached today's ceiling. */
const capped = (fields: Partial<Membership> = {}) => fan({ earned: 1000, day: TODAY, today: DAILY_STREAMS, ...fields });

/** Edit with each text in turn, a second apart, and say whether the minute counted. */
function codes(texts: readonly string[], start = NOON): boolean {
  let minute: Minute | undefined;
  texts.forEach((text, i) => (minute = noteEdit(minute, text, start + i * 1000)));
  return isCodingMinute(minute!);
}

/** Credit that many coding minutes in a row. */
function code(membership: Membership, minutes: number, start = NOON): Membership {
  let result = membership;
  for (let i = 0; i < minutes; i++) {
    result = earn(result, "coding", start + i * MINUTE);
  }
  return result;
}

describe("coding minutes", () => {
  it("counts a minute once it has enough different edits", () => {
    expect(codes(["a", "b", "c", "d"])).toBe(false);
    expect(codes(["a", "b", "c", "d", ""])).toBe(true);
  });

  it("does not count a held key, a held backspace or a paste loop", () => {
    expect(codes(Array(50).fill("a"))).toBe(false);
    expect(codes(Array(50).fill(""))).toBe(false);
    expect(codes(Array.from({ length: 50 }, (_, i) => (i % 2 ? "" : "const x = 1;\n")))).toBe(false);
  });

  it("starts over each clock minute", () => {
    let minute: Minute | undefined;
    for (const [i, text] of ["a", "b", "c", "d"].entries()) {
      minute = noteEdit(minute, text, NOON + i);
    }
    minute = noteEdit(minute, "e", NOON + MINUTE);
    expect(minute.edits).toEqual(["e"]);
  });

  it("returns the same minute when an edit adds nothing, and keeps no more edits than it needs", () => {
    let minute = noteEdit(undefined, "a", NOON);
    expect(noteEdit(minute, "a", NOON + 1)).toBe(minute);
    for (let i = 0; i < 20; i++) {
      minute = noteEdit(minute, `edit ${i}`, NOON + i);
    }
    expect(minute.edits).toHaveLength(MINUTE_EDITS);
    expect(noteEdit(minute, "another", NOON + 30)).toBe(minute);
  });
});

describe("earning streams", () => {
  it("pays the owner's amounts", () => {
    expect(STREAMS).toEqual({ coding: 2, active: 1, save: 1, command: 1, task: 3, commit: 5, prompt: 2 });
    for (const deed of Object.keys(STREAMS) as Deed[]) {
      expect(earn(startMembership(), deed), deed).toMatchObject({ earned: STREAMS[deed], today: STREAMS[deed] });
    }
    expect(DAILY_STREAMS).toBe(600);
  });

  it("rests each thing for its own time, whatever else pays meanwhile", () => {
    expect(REST_MS).toEqual({ save: 30_000, command: 10_000, task: 60_000, commit: 60_000 });
    for (const deed of Object.keys(REST_MS) as Rested[]) {
      const once = earn(startMembership(), deed);
      expect(earn(once, deed, NOON + REST_MS[deed] - 1), deed).toBe(once);
      expect(earn(once, deed, NOON + REST_MS[deed]).earned, deed).toBe(2 * STREAMS[deed]);
      const other = deed === "save" ? "command" : "save";
      expect(earn(once, other).earned, deed).toBe(STREAMS[deed] + STREAMS[other]);
    }
  });

  it("pays for a save loop once a rest, not once a save", () => {
    let membership = startMembership();
    for (let i = 0; i < 600; i++) {
      membership = earn(membership, "save", NOON + i * 100);
    }
    expect(membership.earned).toBe(2);
  });

  it("pays for a minute once, even when another window asks as well", () => {
    for (const deed of ["coding", "active"] as const) {
      const paid = earn(startMembership(), deed);
      expect(earn(paid, deed, NOON + 59_000)).toBe(paid);
      expect(earn(paid, deed, NOON + MINUTE).earned).toBe(2 * STREAMS[deed]);
    }
  });

  it("pays a minute as coding or as active, never as both", () => {
    const active = earn(startMembership(), "active");
    const both = earn(active, "coding", NOON + 30_000);
    expect(both.earned).toBe(STREAMS.coding);
    expect(earn(both, "active", NOON + 40_000)).toBe(both);
    const coding = earn(startMembership(), "coding");
    expect(earn(coding, "active", NOON + 1000)).toBe(coding);
    expect(both.minutes).toEqual({ "drama/winter": 1 });
  });

  it("pays for every prompt", () => {
    expect(earn(earn(startMembership(), "prompt"), "prompt").earned).toBe(2 * STREAMS.prompt);
  });

  it("pays for a commit once, however late another window notices it", () => {
    const paid = creditCommit(startMembership(), "a1", WINTER, NOON);
    expect(paid.earned).toBe(STREAMS.commit);
    expect(creditCommit(paid, "a1", WINTER, NOON + 30 * MINUTE)).toBe(paid);
    const soon = creditCommit(paid, "b2", WINTER, NOON + 5000);
    expect(soon.earned).toBe(STREAMS.commit);
    expect(creditCommit(soon, "b2", WINTER, NOON + 30 * MINUTE)).toBe(soon);
    expect(creditCommit(soon, "c3", WINTER, NOON + 30 * MINUTE).earned).toBe(2 * STREAMS.commit);
  });

  it("stops at the daily ceiling, paying what is left of it", () => {
    const full = earn(capped({ today: DAILY_STREAMS - 1 }), "commit");
    expect(full).toMatchObject({ earned: 1001, today: DAILY_STREAMS });
    expect(code(full, 30).earned).toBe(1001);
    for (const deed of ["save", "command", "task", "prompt"] as const) {
      expect(earn(full, deed)).toBe(full);
    }
  });

  it("starts a new day's ceiling at local midnight", () => {
    const night = new Date(2026, 5, 10, 23, 59, 30).getTime();
    const before = earn(fan({ earned: 1000 }), "coding", night);
    const full = { ...before, today: DAILY_STREAMS };
    const after = earn(full, "coding", night + MINUTE);
    expect(after.day).not.toBe(before.day);
    expect(after).toMatchObject({ earned: before.earned + STREAMS.coding, today: STREAMS.coding });
  });

  it("keeps earning when the clock is set back, still under a ceiling", () => {
    const later = new Date(2030, 0, 1, 12).getTime();
    const ahead = earn(earn(startMembership(), "coding", later), "save", later);
    const back = earn(earn(ahead, "coding"), "save");
    expect(back).toMatchObject({ earned: 6, today: 3 });
    expect(code(back, 700, NOON + MINUTE).today).toBe(DAILY_STREAMS);
  });
});

describe("minutes towards her card", () => {
  const minutes = (membership: Membership) => cardMinutes(membership.minutes, "drama", "winter");

  it("counts a minute that was coding, active or worked by Claude, once between them", () => {
    let membership = creditWork(startMembership(), 1, WINTER, NOON);
    expect(minutes(membership)).toBe(1);
    membership = earn(earn(membership, "active", NOON + 1000), "coding", NOON + 2000);
    membership = creditWork(membership, 1, WINTER, NOON + 30_000);
    expect(membership).toMatchObject({ earned: 2 + STREAMS.coding });
    expect(minutes(membership)).toBe(1);
    expect(minutes(earn(membership, "active", NOON + MINUTE))).toBe(2);
  });

  it("counts none for a save, a command, a task, a commit or a prompt alone", () => {
    for (const deed of ["save", "command", "task", "commit", "prompt"] as const) {
      expect(minutes(earn(startMembership(), deed)), deed).toBe(0);
    }
  });

  it("counts the minutes a long spell of work covered, less those counted already", () => {
    // Ten minutes of work, heard of all at once.
    const alone = creditWork(startMembership(), 20, WINTER, NOON);
    expect(minutes(alone)).toBe(11);
    const coded = earn(startMembership(), "coding", NOON - 4 * MINUTE);
    expect(minutes(creditWork(coded, 20, WINTER, NOON))).toBe(1 + 4);
    expect(minutes(creditWork(alone, 20, WINTER, NOON + 1000))).toBe(11);
  });

  it("goes on past the daily ceiling", () => {
    const full = code(capped(), 7);
    expect(full.earned).toBe(1000);
    expect(minutes(full)).toBe(7);
  });
});

describe("encore", () => {
  /** One stream short of LV 3. */
  const almost = (fields: Partial<Membership> = {}) => fan({ earned: 119, ...fields });
  const on = { encoreUntil: NOON + ENCORE_MS };

  it("starts on a level-up and lasts fifteen minutes", () => {
    const before = almost();
    expect(encoreMinutes(before, NOON)).toBe(0);
    const after = earn(before, "save");
    expect(after.encoreUntil).toBe(NOON + 15 * MINUTE);
    expect(encoreMinutes(after, NOON)).toBe(15);
    expect(encoreMinutes(after, NOON + 13.5 * MINUTE)).toBe(2);
    expect(encoreMinutes(after, NOON + ENCORE_MS - 1)).toBe(1);
    expect(encoreMinutes(after, NOON + ENCORE_MS)).toBe(0);
    expect(earn(fan({ earned: 50 }), "save").encoreUntil).toBe(0);
  });

  it("starts on every new photocard star, even past the daily ceiling", () => {
    for (const { minutes } of CARDS) {
      const before = capped({ minutes: { "drama/winter": minutes - 1 } });
      expect(earn(before, "active").encoreUntil).toBe(NOON + ENCORE_MS);
      expect(creditWork(before, 1, WINTER, NOON).encoreUntil).toBe(NOON + ENCORE_MS);
      expect(credit(before, "active", KARINA, NOON).encoreUntil).toBe(0);
    }
  });

  it("starts over on another level or star, without adding up", () => {
    const later = NOON + 10 * MINUTE;
    expect(earn(almost(on), "save", later).encoreUntil).toBe(later + ENCORE_MS);
    expect(earn(fan({ earned: 50, ...on }), "save", later).encoreUntil).toBe(on.encoreUntil);
  });

  it("doubles every award while it lasts, and not after", () => {
    for (const deed of Object.keys(STREAMS) as Deed[]) {
      expect(earn(fan({ earned: 5000, ...on }), deed).earned, deed).toBe(5000 + 2 * STREAMS[deed]);
      expect(earn(fan({ earned: 5000, ...on }), deed, NOON + ENCORE_MS).earned, deed).toBe(5000 + STREAMS[deed]);
    }
    expect(creditWork(fan({ earned: 5000, ...on }), 3, WINTER, NOON).earned).toBe(5006);
  });

  it("does not double the award that sets it off, but doubles the next", () => {
    expect(earn(almost(), "commit").earned).toBe(119 + 5);
    expect(creditWork(almost(), 3, WINTER, NOON).earned).toBe(119 + 1 + 2 + 2);
  });

  it("keeps the doubled part out of the daily ceiling, so it still pays on a full day", () => {
    expect(earn(fan({ earned: 5000, ...on }), "commit").today).toBe(5);
    const full = earn(capped(on), "commit");
    expect(full).toMatchObject({ earned: 1005, today: DAILY_STREAMS });
    expect(earn(full, "commit", NOON + 1000)).toBe(full);
    expect(earn(capped({ ...on, today: DAILY_STREAMS - 2 }), "commit")).toMatchObject({ earned: 1007, today: DAILY_STREAMS });
  });

  it("is over, not endless, when the clock is set back", () => {
    expect(encoreMinutes(fan({ encoreUntil: NOON + 365 * 24 * 60 * MINUTE }), NOON)).toBe(0);
    // A page a little behind the extension's clock still shows the start of it.
    expect(encoreMinutes(fan(on), NOON - 5000)).toBe(15);
  });

  it("is not set off by a gift", () => {
    expect(give(fan({ earned: 750 }), "winter", "cake").encoreUntil).toBe(0);
  });
});

describe("level", () => {
  it("follows 30 x (level - 1) squared", () => {
    expect([1, 2, 3, 6, 12].map(streamsFor)).toEqual([0, 30, 120, 750, 3630]);
    for (let level = 2; level < 60; level++) {
      expect(levelAt(streamsFor(level))).toBe(level);
      expect(levelAt(streamsFor(level) - 1)).toBe(level - 1);
    }
  });

  it("fills from empty at one level to the next", () => {
    expect(levelProgress(0)).toBe(0);
    expect(levelProgress(15)).toBe(0.5);
    expect(levelProgress(30)).toBe(0);
    expect(levelProgress(119)).toBeLessThan(1);
  });
});

describe("gifts", () => {
  it("lists the seven in order, at the owner's prices and levels", () => {
    expect(GIFT_IDS.map((id) => [id, GIFTS[id].price, GIFTS[id].level, GIFTS[id].keepsake])).toEqual([
      ["letter", 20, 1, false],
      ["bouquet", 60, 2, true],
      ["cup", 80, 3, true],
      ["cake", 100, 3, true],
      ["slogan", 120, 4, true],
      ["plush", 150, 5, true],
      ["wreath", 200, 6, true],
    ]);
    for (const id of GIFT_IDS) {
      expect(GIFTS[id].line.length, id).toBeLessThanOrEqual(60);
    }
    expect(isGiftId("cake")).toBe(true);
    expect(isGiftId("toString")).toBe(false);
    expect(isGiftId(3)).toBe(false);
  });

  it("takes the streams without lowering the level", () => {
    const before = fan({ earned: 120 });
    const after = give(before, "winter", "bouquet");
    expect(balance(after)).toBe(60);
    expect(levelAt(after.earned)).toBe(levelAt(before.earned));
    expect(shelfOf(after, "winter")).toEqual({ owned: ["bouquet"], letters: 0 });
  });

  it("refuses a gift above the level, whatever the balance", () => {
    const before = fan({ earned: 479 });
    expect(standing(before, "winter", "plush")).toBe("locked");
    expect(give(before, "winter", "plush")).toBe(before);
    expect(standing({ ...before, earned: 480 }, "winter", "plush")).toBe("ready");
  });

  it("refuses a gift there are not enough streams for", () => {
    const before = fan({ earned: 120, spent: 61 });
    expect(standing(before, "winter", "bouquet")).toBe("short");
    expect(give(before, "winter", "bouquet")).toBe(before);
    expect(standing({ ...before, spent: 60 }, "winter", "bouquet")).toBe("ready");
  });

  it("gives a keepsake to each member once", () => {
    const once = give(fan({ earned: 750 }), "winter", "cake");
    expect(standing(once, "winter", "cake")).toBe("owned");
    expect(give(once, "winter", "cake")).toBe(once);
    const both = give(once, "karina", "cake");
    expect(shelfOf(both, "karina").owned).toEqual(["cake"]);
    expect(shelfOf(both, "winter").owned).toEqual(["cake"]);
    expect(shelfOf(both, "giselle").owned).toEqual([]);
    expect(both.spent).toBe(2 * GIFTS.cake.price);
  });

  it("counts letters for each member, as many as the streams allow", () => {
    let membership = fan({ earned: 65 });
    for (let i = 0; i < 10; i++) {
      membership = give(membership, "ningning", "letter");
    }
    expect(shelfOf(membership, "ningning")).toEqual({ owned: [], letters: 3 });
    expect(shelfOf(membership, "winter").letters).toBe(0);
    expect(balance(membership)).toBe(5);
  });
});

describe("photocards", () => {
  it("gives a card at 30, 120 and 300 minutes", () => {
    expect([0, 29, 30, 119, 120, 299, 300, 9999].map(starsAt)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
    expect(CARD_COUNT).toBe(144);
  });

  it("measures the way from one star to the next, and stops at three", () => {
    expect([0, 15, 30, 75, 119, 120, 210].map(starProgress)).toEqual([0, 0.5, 0, 0.5, 89 / 90, 0, 0.5]);
    expect(starProgress(300)).toBeUndefined();
    expect(starProgress(9999)).toBeUndefined();
  });

  it("counts minutes for whoever was on stage in that era alone", () => {
    let membership = code(startMembership(), 30);
    membership = credit(membership, "coding", KARINA, NOON + 40 * MINUTE);
    membership = credit(membership, "active", { crew: "whiplash", member: "winter" }, NOON + 41 * MINUTE);
    expect(membership.minutes).toEqual({ "drama/winter": 30, "drama/karina": 1, "whiplash/winter": 1 });
    expect(cardsEarned(membership.minutes)).toBe(1);
  });

  it("totals every card, and ignores minutes for an era or member it does not know", () => {
    const everything = Object.fromEntries(Object.entries(CREWS).flatMap(([era, members]) => members.map((member) => [`${era}/${member}`, CARDS[2].minutes])));
    expect(cardsEarned(everything)).toBe(CARD_COUNT);
    expect(cardsEarned({ "next-era/winter": 999, "drama/nobody": 999 })).toBe(0);
  });
});

describe("news for the page", () => {
  it("is quiet when nothing changed or the progress was reset", () => {
    const membership = fan({ earned: 500, minutes: { "drama/winter": 200 }, shelves: { winter: { owned: ["cake"], letters: 2 } } });
    expect(news(membership, membership)).toEqual({ streams: 0, levelUp: false });
    expect(news(membership, startMembership())).toEqual({ streams: 0, levelUp: false });
  });

  it("reports streams, a level, a card and its stars", () => {
    const before = fan({ earned: 29, minutes: { "drama/winter": 119, "girls/karina": 40 } });
    const after = earn(before, "coding");
    expect(news(before, after)).toEqual({ streams: 2, levelUp: true, card: { era: "drama", member: "winter", stars: 2 } });
  });

  it("reports the gift", () => {
    const before = fan({ earned: 750 });
    expect(news(before, give(before, "winter", "letter")).gift).toEqual({ id: "letter", member: "winter" });
    expect(news(before, give(before, "winter", "wreath")).gift).toEqual({ id: "wreath", member: "winter" });
  });
});

describe("reading a save", () => {
  it("round-trips", () => {
    const worked = creditEvent(code(fan({ earned: 700 }), 31), { t: NOON, session: "s", event: "prompt", cwd: "/" }, WINTER, NOON);
    const membership = give(creditCommit(earn(worked, "save"), "abc", WINTER, NOON), "winter", "letter");
    expect(membership).toMatchObject({ lastCommit: "abc", sessions: { s: { working: true } } });
    expect(membership.encoreUntil).toBeGreaterThan(NOON);
    expect(parseMembership(JSON.parse(JSON.stringify(membership)))).toEqual(membership);
  });

  it("refuses what is not a save, or is from another version", () => {
    for (const raw of [undefined, null, 3, "x", [], {}, { version: 0, earned: 9 }, { version: "1", earned: 9 }]) {
      expect(parseMembership(raw)).toBeUndefined();
      expect(isNewerSave(raw)).toBe(false);
    }
    expect(parseMembership({ version: MEMBERSHIP_VERSION + 1, earned: 9 })).toBeUndefined();
    expect(isNewerSave({ version: MEMBERSHIP_VERSION + 1 })).toBe(true);
  });

  it("falls back field by field when values make no sense", () => {
    const parsed = parseMembership({
      version: 2,
      earned: 100,
      spent: 900,
      shelves: { winter: { owned: ["cake", 4, "cake", "banner"], letters: -2 }, karina: null },
      minutes: { "drama/winter": 12.5, "drama/karina": 30 },
      lastMinute: "soon",
      minuteStreams: -1,
      paidAt: { save: 5, command: "now", dance: 3 },
      lastCommit: 12,
      sessions: { a: { lastT: 9, working: "yes", bankedMs: 1.5 }, b: null },
      encoreUntil: Infinity,
      day: 7,
      today: 1e9,
    });
    expect(parsed).toEqual({
      version: 2,
      earned: 100,
      spent: 100,
      // A gift this version does not know is kept for the one that does.
      shelves: { winter: { owned: ["cake", "banner"], letters: 0 }, karina: { owned: [], letters: 0 } },
      minutes: { "drama/winter": 0, "drama/karina": 30 },
      lastMinute: 0,
      minuteStreams: 0,
      paidAt: { save: 5, command: 0, task: 0, commit: 0 },
      lastCommit: "",
      sessions: { a: { lastT: 9, working: false, bankedMs: 0 }, b: { lastT: 0, working: false, bankedMs: 0 } },
      encoreUntil: 0,
      day: "",
      today: DAILY_STREAMS,
    });
    expect(parseMembership({ version: 2, earned: NaN, shelves: [], minutes: "x", paidAt: [], sessions: 4 })).toEqual(startMembership());
  });

  it("brings a version 1 save forward with everything it held", () => {
    const old = {
      version: 1,
      earned: 340,
      spent: 80,
      shelves: { winter: { owned: ["bouquet"], letters: 1 } },
      minutes: { "drama/winter": 90 },
      lastMinute: clockMinute(NOON),
      minutesSinceWin: 2,
      day: TODAY,
      today: 200,
    };
    const { minutesSinceWin: _, ...kept } = old;
    const membership = parseMembership(old)!;
    expect(membership).toEqual({ ...startMembership(), ...kept, version: 2 });
    expect(earn(membership, "save")).toMatchObject({ version: 2, earned: 341, today: 201 });
  });
});

describe("stage store", () => {
  let folder: string;
  let file: string;
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "aespa-stage-"));
    file = join(folder, "storage", "membership.json");
  });
  afterEach(() => rmSync(folder, { recursive: true }));

  const add = (membership: Membership) => ({ ...membership, earned: membership.earned + 1 });
  const seed = (text: string) => {
    openStageStore(file).update(add);
    writeFileSync(file, text);
  };

  it("starts fresh with no file, and writes none until something changes", () => {
    const store = openStageStore(file);
    expect(store.read()).toEqual(startMembership());
    expect(store.update((membership) => membership)).toEqual(startMembership());
    expect(readdirSync(folder)).toEqual([]);
  });

  it("says a change was not saved when the file cannot be written, and keeps what was saved", () => {
    const store = openStageStore(file);
    store.update(add);
    chmodSync(join(folder, "storage"), 0o500);
    try {
      expect(store.update(add)).toBeUndefined();
    } finally {
      chmodSync(join(folder, "storage"), 0o700);
    }
    expect(store.read().earned).toBe(1);
  });

  it("builds on what another window saved, and leaves no temporary file", () => {
    const one = openStageStore(file);
    const two = openStageStore(file);
    one.read();
    two.update(add);
    two.update(add);
    expect(one.update(add)?.earned).toBe(3);
    expect(two.read().earned).toBe(3);
    expect(readdirSync(join(folder, "storage"))).toEqual(["membership.json"]);
  });

  it("pays two windows once for the same minute", () => {
    const pay = (membership: Membership) => earn(membership, "coding");
    openStageStore(file).update(pay);
    expect(openStageStore(file).update(pay)?.earned).toBe(STREAMS.coding);
  });

  it("starts over from a corrupt file, keeping it aside", () => {
    seed("{ nope");
    const store = openStageStore(file);
    expect(store.read()).toEqual(startMembership());
    expect(store.update(add)?.earned).toBe(1);
    expect(readFileSync(`${file}.unreadable`, "utf8")).toBe("{ nope");
  });

  it("never writes over a newer version's file, and goes on showing what it last saw", () => {
    const store = openStageStore(file);
    store.update(add);
    const newer = JSON.stringify({ version: MEMBERSHIP_VERSION + 1, earned: 5000 });
    writeFileSync(file, newer);
    expect(store.update(add)).toBeUndefined();
    expect(store.read().earned).toBe(1);
    expect(readFileSync(file, "utf8")).toBe(newer);
  });

  it("does not take a file it cannot read for a missing one", () => {
    // A folder in the file's place fails to read with an error other than "not found".
    const store = openStageStore(join(folder));
    expect(store.update(add)).toBeUndefined();
  });
});
