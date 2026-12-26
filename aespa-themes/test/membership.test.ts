import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openStageStore } from "../src/extension/stageStore.js";
import { CARDS, CARD_COUNT, cardMinutes, cardsEarned, starProgress, starsAt } from "../src/stage/cards.js";
import { CREWS } from "../src/stage/crew.js";
import { GIFTS, GIFT_IDS, isGiftId } from "../src/stage/gifts.js";
import {
  DAILY_STREAMS,
  MEMBERSHIP_VERSION,
  MINUTE_STREAMS,
  WIN_MINUTES,
  WIN_STREAMS,
  balance,
  creditMinute,
  creditWin,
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
} from "../src/stage/membership.js";
import { MINUTE_EDITS, isCodingMinute, noteEdit, type Minute } from "../src/stage/minute.js";

const MINUTE = 60_000;
/** Noon, local time, so a test only crosses midnight when it means to. */
const NOON = new Date(2026, 5, 10, 12, 0, 0).getTime();

const fan = (fields: Partial<Membership>): Membership => ({ ...startMembership(), ...fields });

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
    result = creditMinute(result, "drama", "winter", start + i * MINUTE);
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
  it("pays for a minute once, even when another window asks as well", () => {
    const paid = creditMinute(startMembership(), "drama", "winter", NOON);
    expect(paid.earned).toBe(MINUTE_STREAMS);
    expect(creditMinute(paid, "drama", "winter", NOON + 59_000)).toBe(paid);
    expect(creditMinute(paid, "drama", "winter", NOON + MINUTE).earned).toBe(2 * MINUTE_STREAMS);
  });

  it("pays for a win only after enough coding, so a save loop is paid once", () => {
    const early = code(startMembership(), WIN_MINUTES - 1);
    expect(creditWin(early, NOON)).toBe(early);
    let membership = code(startMembership(), WIN_MINUTES);
    for (let i = 0; i < 100; i++) {
      membership = creditWin(membership, NOON + WIN_MINUTES * MINUTE + i);
    }
    expect(membership.earned).toBe(WIN_MINUTES * MINUTE_STREAMS + WIN_STREAMS);
    expect(membership.minutesSinceWin).toBe(0);
  });

  it("does not save up wins", () => {
    let membership = code(startMembership(), WIN_MINUTES * 4);
    membership = creditWin(creditWin(membership, NOON), NOON);
    expect(membership.earned).toBe(WIN_MINUTES * 4 * MINUTE_STREAMS + WIN_STREAMS);
  });

  it("stops at the daily ceiling, paying what is left of it", () => {
    const day = creditMinute(startMembership(), "drama", "winter", NOON).day;
    const near = fan({ earned: 1000, day, today: DAILY_STREAMS - 1, minutesSinceWin: WIN_MINUTES });
    const full = creditWin(near, NOON);
    expect(full).toMatchObject({ earned: 1001, today: DAILY_STREAMS });
    expect(code(full, 30).earned).toBe(1001);
    const waiting = { ...full, minutesSinceWin: WIN_MINUTES };
    expect(creditWin(waiting, NOON)).toBe(waiting);
  });

  it("keeps counting towards her card past the ceiling", () => {
    const day = creditMinute(startMembership(), "drama", "winter", NOON).day;
    const full = fan({ earned: 1000, day, today: DAILY_STREAMS });
    expect(cardMinutes(code(full, 7).minutes, "drama", "winter")).toBe(7);
  });

  it("starts a new day's ceiling at local midnight", () => {
    const night = new Date(2026, 5, 10, 23, 59, 30).getTime();
    const before = creditMinute(fan({ earned: 1000 }), "drama", "winter", night);
    const full = { ...before, today: DAILY_STREAMS };
    const after = creditMinute(full, "drama", "winter", night + MINUTE);
    expect(after.day).not.toBe(before.day);
    expect(after).toMatchObject({ earned: before.earned + MINUTE_STREAMS, today: MINUTE_STREAMS });
  });

  it("keeps earning when the clock is set back, still under a ceiling", () => {
    const ahead = creditMinute(startMembership(), "drama", "winter", new Date(2030, 0, 1, 12).getTime());
    const back = creditMinute(ahead, "drama", "winter", NOON);
    expect(back).toMatchObject({ earned: 2 * MINUTE_STREAMS, today: MINUTE_STREAMS });
    expect(code(back, 400, NOON + MINUTE).today).toBe(DAILY_STREAMS);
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
    membership = creditMinute(membership, "drama", "karina", NOON + 40 * MINUTE);
    membership = creditMinute(membership, "whiplash", "winter", NOON + 41 * MINUTE);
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
    const after = creditMinute(before, "drama", "winter", NOON);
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
    const membership = give(creditWin(code(fan({ earned: 700 }), 31), NOON), "winter", "letter");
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
      version: 1,
      earned: 100,
      spent: 900,
      shelves: { winter: { owned: ["cake", 4, "cake", "banner"], letters: -2 }, karina: null },
      minutes: { "drama/winter": 12.5, "drama/karina": 30 },
      lastMinute: "soon",
      minutesSinceWin: 99,
      day: 7,
      today: 1e9,
    });
    expect(parsed).toEqual({
      version: 1,
      earned: 100,
      spent: 100,
      // A gift this version does not know is kept for the one that does.
      shelves: { winter: { owned: ["cake", "banner"], letters: 0 }, karina: { owned: [], letters: 0 } },
      minutes: { "drama/winter": 0, "drama/karina": 30 },
      lastMinute: 0,
      minutesSinceWin: WIN_MINUTES,
      day: "",
      today: DAILY_STREAMS,
    });
    expect(parseMembership({ version: 1, earned: NaN, shelves: [], minutes: "x" })).toEqual(startMembership());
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

  const earn = (membership: Membership) => ({ ...membership, earned: membership.earned + 1 });
  const seed = (text: string) => {
    openStageStore(file).update(earn);
    writeFileSync(file, text);
  };

  it("starts fresh with no file, and writes none until something changes", () => {
    const store = openStageStore(file);
    expect(store.read()).toEqual(startMembership());
    expect(store.update((membership) => membership)).toEqual(startMembership());
    expect(readdirSync(folder)).toEqual([]);
  });

  it("builds on what another window saved, and leaves no temporary file", () => {
    const one = openStageStore(file);
    const two = openStageStore(file);
    one.read();
    two.update(earn);
    two.update(earn);
    expect(one.update(earn)?.earned).toBe(3);
    expect(two.read().earned).toBe(3);
    expect(readdirSync(join(folder, "storage"))).toEqual(["membership.json"]);
  });

  it("pays two windows once for the same minute", () => {
    const pay = (membership: Membership) => creditMinute(membership, "drama", "winter", NOON);
    openStageStore(file).update(pay);
    expect(openStageStore(file).update(pay)?.earned).toBe(MINUTE_STREAMS);
  });

  it("starts over from a corrupt file, keeping it aside", () => {
    seed("{ nope");
    const store = openStageStore(file);
    expect(store.read()).toEqual(startMembership());
    expect(store.update(earn)?.earned).toBe(1);
    expect(readFileSync(`${file}.unreadable`, "utf8")).toBe("{ nope");
  });

  it("never writes over a newer version's file, and goes on showing what it last saw", () => {
    const store = openStageStore(file);
    store.update(earn);
    const newer = JSON.stringify({ version: MEMBERSHIP_VERSION + 1, earned: 5000 });
    writeFileSync(file, newer);
    expect(store.update(earn)).toBeUndefined();
    expect(store.read().earned).toBe(1);
    expect(readFileSync(file, "utf8")).toBe(newer);
  });

  it("does not take a file it cannot read for a missing one", () => {
    // A folder in the file's place fails to read with an error other than "not found".
    const store = openStageStore(join(folder));
    expect(store.update(earn)).toBeUndefined();
  });
});
