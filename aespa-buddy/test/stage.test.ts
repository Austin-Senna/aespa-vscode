import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import pkg from "../package.json" with { type: "json" };
import { contrast } from "../src/color.js";
import { ALBUM } from "../src/stage/album.js";
import { BACKDROPS, PATTERNS } from "../src/stage/backdrops.js";
import { CARDS, CLOSE_UP, STEP_BACK } from "../src/stage/cards.js";
import { CREWS, DEFAULT_MEMBER, FRAME_COUNT, FRAME_HEIGHT, FRAME_WIDTH, LOOPS, TRANSITIONS, TRANSITION_FPS, bridge, frameAt, stageMember } from "../src/stage/crew.js";
import { crowdPose, fansAt, seatFans } from "../src/stage/crowd.js";
import { isCandleLit } from "../src/stage/dates.js";
import { EMBLEMS, LARGE_EMBLEMS } from "../src/stage/emblems.js";
import { DEFAULT_ERA, ERAS, eraOfTheme, findEra, stageEra, stepEra } from "../src/stage/eras.js";
import { GIFT_IDS } from "../src/stage/gifts.js";
import { CHEER_MS, CHEER_REST_MS, SING_MS, SLEEP_AFTER_MS, THANKS_MS, accompany, cheerBack, feed, moodAt, startPulse, thank } from "../src/stage/mood.js";
import { MOTIFS } from "../src/stage/motifs.js";
import { ERA_COMMANDS, isEraMove } from "../src/stage/moves.js";
import { FAN_HEIGHT, FAN_LOOKS, FAN_WIDTH, giftPixels, isBlinking, shelfPixels } from "../src/stage/pixels.js";
import { sceneFor, stageHtml } from "../src/stage/scene.js";
import { statusText } from "../src/stage/statusText.js";

const ROOT = resolve(import.meta.dirname, "..");
const sceneOf = (slug: string, member?: unknown) => sceneFor(findEra(slug)!, member);

describe("the era on stage", () => {
  const following = { followTheme: true, hasThemes: true, colorTheme: "aespa-drama", saved: "girls" };

  it("is the color theme's while there is one to follow", () => {
    expect(stageEra(following)).toEqual({ era: findEra("drama"), followed: true });
    for (const { slug } of ERAS) {
      expect(stageEra({ ...following, colorTheme: `aespa-${slug}` }).era.slug).toBe(slug);
    }
  });

  it("is the stage's own with the setting off, without aespa Themes, or with any other theme", () => {
    for (const sources of [{ followTheme: false }, { hasThemes: false }, { colorTheme: "Dark 2026" }, { colorTheme: undefined }]) {
      expect(stageEra({ ...following, ...sources }), JSON.stringify(sources)).toEqual({ era: findEra("girls"), followed: false });
    }
  });

  it("starts as the default, which a save that makes no sense falls back to", () => {
    for (const saved of [undefined, "next-era", "toString", 3]) {
      expect(stageEra({ ...following, followTheme: false, saved })).toEqual({ era: findEra(DEFAULT_ERA), followed: false });
    }
    expect(stageEra({ ...following, saved: undefined }).era.slug).toBe("drama");
  });

  it("goes round the twelve in release order", () => {
    expect(ERAS).toHaveLength(12);
    expect(ERAS.map((era) => era.year)).toEqual(ERAS.map((era) => era.year).sort());
    expect(stepEra(findEra("black-mamba")!, "next").slug).toBe("next-level");
    expect(stepEra(findEra("black-mamba")!, "previous").slug).toBe("kiss-n-tell");
    expect(stepEra(findEra("kiss-n-tell")!, "next").slug).toBe("black-mamba");
  });

  it("knows aespa Themes' color themes by id only", () => {
    expect(eraOfTheme("aespa-my-world")?.title).toBe("MY WORLD");
    expect(eraOfTheme("my-world")).toBeUndefined();
    expect(eraOfTheme("aespa-next-era")).toBeUndefined();
  });
});

describe("the status bar button", () => {
  it("shows the level, and the minutes left of an encore while there is one", () => {
    expect(statusText(6, 0)).toBe("$(sparkle) LV 6");
    expect(statusText(12, 14)).toBe("$(sparkle) LV 12 $(flame) 14m");
  });
});

describe("stage mood", () => {
  it("idles until there is activity, then sleeps after a long quiet", () => {
    const pulse = startPulse(1000);
    expect(moodAt(pulse, 1000)).toBe("idle");
    expect(moodAt(pulse, 1000 + SLEEP_AFTER_MS - 1)).toBe("idle");
    expect(moodAt(pulse, 1000 + SLEEP_AFTER_MS)).toBe("sleep");
  });

  it("sings while typing continues and for a moment after it stops", () => {
    let pulse = feed(startPulse(0), "type", 1000);
    expect(moodAt(pulse, 1000)).toBe("sing");
    pulse = feed(pulse, "type", 3000);
    expect(moodAt(pulse, 3000 + SING_MS - 1)).toBe("sing");
    expect(moodAt(pulse, 3000 + SING_MS)).toBe("idle");
  });

  it("cheers on a win, over singing, then goes back to singing", () => {
    const pulse = feed(feed(startPulse(0), "type", 1000), "win", 1500);
    expect(moodAt(pulse, 1500)).toBe("cheer");
    expect(moodAt(pulse, 1500 + CHEER_MS)).toBe("sing");
    expect(moodAt(pulse, 1000 + SING_MS)).toBe("idle");
  });

  it("wakes on any activity", () => {
    const asleep = startPulse(0);
    expect(moodAt(asleep, SLEEP_AFTER_MS + 5)).toBe("sleep");
    expect(moodAt(feed(asleep, "type", SLEEP_AFTER_MS + 5), SLEEP_AFTER_MS + 6)).toBe("sing");
    expect(moodAt(feed(asleep, "win", SLEEP_AFTER_MS + 5), SLEEP_AFTER_MS + 5 + CHEER_MS)).toBe("idle");
  });
});

describe("while Claude works", () => {
  it("keeps her singing for as long as it takes, then idling before she sleeps", () => {
    const pulse = accompany(startPulse(0), true, 1000);
    expect(moodAt(pulse, 1000)).toBe("sing");
    expect(moodAt(pulse, 1000 + 2 * SLEEP_AFTER_MS)).toBe("sing");
    const done = accompany(pulse, false, 1000 + 2 * SLEEP_AFTER_MS);
    expect(moodAt(done, 1000 + 2 * SLEEP_AFTER_MS)).toBe("idle");
    expect(moodAt(done, 1000 + 3 * SLEEP_AFTER_MS)).toBe("sleep");
  });

  it("wakes her, and lets a cheer or her thanks cut in", () => {
    const pulse = accompany(startPulse(0), true, SLEEP_AFTER_MS + 1);
    expect(moodAt(pulse, SLEEP_AFTER_MS + 1)).toBe("sing");
    expect(moodAt(feed(pulse, "win", SLEEP_AFTER_MS + 2), SLEEP_AFTER_MS + 2)).toBe("cheer");
    expect(moodAt(thank(pulse, SLEEP_AFTER_MS + 2), SLEEP_AFTER_MS + 2)).toBe("thanks");
  });

  it("does not wake her by saying that nothing is working", () => {
    const pulse = startPulse(0);
    expect(accompany(pulse, false, 5000)).toBe(pulse);
  });
});

describe("a gift", () => {
  it("gets her thanks over anything else she is doing, then she goes back to it", () => {
    const pulse = thank(feed(feed(startPulse(0), "type", 1000), "win", 1100), 1200);
    expect(moodAt(pulse, 1200)).toBe("thanks");
    expect(moodAt(pulse, 1200 + THANKS_MS - 1)).toBe("thanks");
    expect(moodAt(pulse, 1200 + THANKS_MS)).toBe("sing");
    expect(moodAt(thank(startPulse(0), SLEEP_AFTER_MS + 1), SLEEP_AFTER_MS + 2)).toBe("thanks");
  });

  it("is not interrupted by a click, and has the crowd jumping as for a cheer", () => {
    const pulse = thank(startPulse(0), 1000);
    expect(cheerBack(pulse, 1500)).toBe(pulse);
    expect(cheerBack(pulse, 1000 + THANKS_MS + CHEER_REST_MS)).not.toBe(pulse);
    expect(crowdPose("thanks", 2, 3)).toEqual(crowdPose("cheer", 2, 3));
  });
});

describe("clicking her", () => {
  it("makes her cheer once, awake or asleep", () => {
    expect(moodAt(cheerBack(startPulse(0), 0), 0)).toBe("cheer");
    expect(moodAt(cheerBack(startPulse(0), SLEEP_AFTER_MS + 1), SLEEP_AFTER_MS + 1)).toBe("cheer");
  });

  it("does nothing during a cheer or right after one, then works again", () => {
    const pulse = cheerBack(startPulse(0), 1000);
    expect(cheerBack(pulse, 1001)).toBe(pulse);
    expect(cheerBack(pulse, 1000 + CHEER_MS + CHEER_REST_MS - 1)).toBe(pulse);
    expect(cheerBack(pulse, 1000 + CHEER_MS + CHEER_REST_MS)).not.toBe(pulse);
  });
});

describe("stage crew", () => {
  it("has a strip of the declared size for every member it lists", () => {
    for (const [era, members] of Object.entries(CREWS)) {
      expect(members).toEqual(["karina", "giselle", "winter", "ningning"]);
      for (const member of members) {
        const png = readFileSync(resolve(ROOT, "media/stage", era, `${member}.png`));
        expect(png.subarray(1, 4).toString("ascii")).toBe("PNG");
        // IHDR: width then height, big-endian, right after the 8-byte signature and the chunk header.
        expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([FRAME_WIDTH * FRAME_COUNT, FRAME_HEIGHT]);
      }
    }
  });

  it("has a crew for every era, and for no others", () => {
    expect(Object.keys(CREWS).sort()).toEqual(ERAS.map((e) => e.slug).sort());
    expect(CREWS[DEFAULT_ERA]).toBeDefined();
  });

  it("keeps every loop inside the strip", () => {
    for (const mood of ["idle", "sing", "cheer", "thanks", "sleep"] as const) {
      const loop = LOOPS[mood];
      expect(loop.fps).toBeGreaterThan(0);
      expect(loop.frames.length).toBeGreaterThan(0);
      for (const frame of loop.frames) {
        expect(frame).toBeGreaterThanOrEqual(0);
        expect(frame).toBeLessThan(FRAME_COUNT);
      }
    }
  });

  it("keeps every transition inside the strip, clear of the loops, at one speed", () => {
    const looped = new Set(Object.values(LOOPS).flatMap((loop) => loop.frames));
    for (const transition of Object.values(TRANSITIONS)) {
      expect(transition.fps).toBe(TRANSITION_FPS);
      for (const frame of transition.frames) {
        expect(frame).toBeLessThan(FRAME_COUNT);
        expect(looped.has(frame)).toBe(false);
      }
    }
  });

  it("bridges moods forwards, backwards, and through idle", () => {
    const sing = TRANSITIONS["idle>sing"].frames;
    const sleep = TRANSITIONS["idle>sleep"].frames;
    expect(bridge("idle", "sing")).toEqual(sing);
    expect(bridge("sing", "idle")).toEqual([...sing].reverse());
    expect(bridge("cheer", "sing")).toEqual([...TRANSITIONS["sing>cheer"].frames].reverse());
    expect(bridge("sleep", "sing")).toEqual([...sleep].reverse().concat(LOOPS.idle.frames[0], sing));
    expect(bridge("idle", "idle")).toEqual([]);
    for (const from of ["idle", "sing", "cheer", "thanks", "sleep"] as const) {
      for (const to of ["idle", "sing", "cheer", "thanks", "sleep"] as const) {
        expect(bridge(from, to).length > 0).toBe(from !== to);
      }
    }
  });

  it("steps through a loop at its speed and wraps", () => {
    const loop = { frames: [4, 5, 6], fps: 2 };
    expect(frameAt(loop, 0)).toBe(4);
    expect(frameAt(loop, 0.49)).toBe(4);
    expect(frameAt(loop, 0.5)).toBe(5);
    expect(frameAt(loop, 1.5)).toBe(4);
    expect(frameAt(loop, -1)).toBe(4);
  });
});

describe("stage member", () => {
  it("keeps a saved pick and falls back to the default for anything else", () => {
    expect(stageMember("whiplash", "karina")).toBe("karina");
    expect(stageMember("whiplash", undefined)).toBe(DEFAULT_MEMBER);
    expect(stageMember("whiplash", "nobody")).toBe(DEFAULT_MEMBER);
    expect(stageMember("whiplash", 3)).toBe(DEFAULT_MEMBER);
  });

  it("puts the saved member in the scene, in the era's own outfit", () => {
    expect(sceneOf("dirty-work", "giselle")).toMatchObject({ crew: "dirty-work", member: "giselle", members: CREWS["dirty-work"] });
    expect(sceneOf("dirty-work")).toMatchObject({ member: DEFAULT_MEMBER });
  });
});

describe("stage scene", () => {
  it("has a backdrop with a known pattern for every era, and no others", () => {
    expect(Object.keys(BACKDROPS).sort()).toEqual(ERAS.map((e) => e.slug).sort());
    for (const backdrop of Object.values(BACKDROPS)) {
      expect(PATTERNS).toContain(backdrop.pattern);
      for (const color of [backdrop.a, backdrop.b, backdrop.glow, backdrop.ink]) {
        expect(color).toMatch(/^#[0-9A-F]{6}$/);
      }
    }
  });

  it("shows the active era with its own crew", () => {
    const scene = sceneOf("dirty-work");
    expect(scene).toMatchObject({ title: "Dirty Work", year: 2025, crew: "dirty-work", backdrop: BACKDROPS["dirty-work"] });
    expect(scene.pattern).toBe(PATTERNS.indexOf("steel"));
    expect(sceneOf("drama")).toMatchObject({ title: "Drama", crew: "drama", backdrop: BACKDROPS.drama });
  });

  it("puts the title and picker on a plate the era's ink reads on", () => {
    for (const era of ERAS) {
      const { backdrop, plate } = sceneFor(era);
      expect(contrast(backdrop.ink, plate), era.slug).toBeGreaterThanOrEqual(7);
    }
    expect(sceneOf("whiplash").plate).toBe("#FFFFFF");
    expect(sceneOf("drama").plate).toBe("#0B0B10");
  });

  it("scales the sprite with the room there is, with no steps between its smallest and largest", () => {
    const html = stageHtml({ cspSource: "x:", nonce: "n", scriptUri: "x:/s.js", spritesUri: "x:/m", fontUri: "x:/f.ttf" });
    const scales = [...html.matchAll(/--px:([^;}]+)/g)].map((m) => m[1]);
    expect(scales).toEqual([`clamp(1px,min((100vw - 12px)/${FRAME_WIDTH},(100vh - var(--below)*2)/${FRAME_HEIGHT}),8px)`]);
  });

  it("builds a page that can load only the extension's own files", () => {
    const html = stageHtml({ cspSource: "vscode-resource:", nonce: "abc123", scriptUri: "vscode-resource:/dist/stage.js", spritesUri: "vscode-resource:/media/stage", fontUri: "vscode-resource:/media/fonts/PixelifySans.ttf" });
    expect(html).toContain(`content="default-src 'none'; img-src vscode-resource:; font-src vscode-resource:; style-src 'nonce-abc123'; script-src 'nonce-abc123'"`);
    expect(html).toContain(`<script nonce="abc123" src="vscode-resource:/dist/stage.js">`);
    expect(html).toContain(`data-sprites="vscode-resource:/media/stage"`);
    expect(html).not.toMatch(/https?:/);
    expect(html).not.toMatch(/\sstyle="/);
    expect(html).not.toMatch(/\son[a-z]+=/);
    expect(html).not.toMatch(/@import/);
    expect(html.match(/url\([^)]*\)/g)).toEqual([`url("vscode-resource:/media/fonts/PixelifySans.ttf")`]);
  });

  it("ships the font it loads, with its license", () => {
    // sfnt version 1.0, which is how a TrueType file starts.
    expect(readFileSync(resolve(ROOT, "media/fonts/PixelifySans.ttf")).readUInt32BE(0)).toBe(0x00010000);
    expect(readFileSync(resolve(ROOT, "media/fonts/OFL.txt"), "utf8")).toContain("SIL Open Font License, Version 1.1");
    expect(readFileSync(resolve(ROOT, ".vscodeignore"), "utf8")).not.toMatch(/media\/fonts|\.ttf|OFL/);
  });
});

describe("stage crowd", () => {
  it("starts with three fans and grows with the level without end", () => {
    expect([1, 2, 6, 15, 16, 40, 1000].map(fansAt)).toEqual([3, 5, 13, 31, 33, 81, 2001]);
  });

  it("seats everyone it can inside the view, whatever the room", () => {
    for (const width of [180, 220, 297, 480, 900]) {
      for (const height of [44, 60, 165, 300]) {
        for (const fans of [3, 15, 37, 181, 2001]) {
          const spots = seatFans(fans, width, height);
          const room = `${fans} fans in ${width}x${height}`;
          expect(spots.length, room).toBeGreaterThan(0);
          expect(spots.length, room).toBeLessThanOrEqual(fans);
          for (const { x, y, scale } of spots) {
            expect(x, room).toBeGreaterThanOrEqual(0);
            expect(x + FAN_WIDTH * scale, room).toBeLessThanOrEqual(width);
            expect(y, room).toBeGreaterThanOrEqual(0);
          }
        }
      }
    }
  });

  it("puts the first fans in the middle, and larger than a full row", () => {
    const [few, full] = [seatFans(3, 300, 165), seatFans(61, 300, 165)];
    expect(few).toHaveLength(3);
    expect(few.every((spot) => spot.row === 0)).toBe(true);
    expect(Math.min(...few.map((spot) => spot.x)) + Math.max(...few.map((spot) => spot.x)) + FAN_WIDTH * few[0].scale).toBeCloseTo(300);
    expect(few[0].scale).toBeGreaterThan(full[0].scale);
  });

  it("fills the front row, then smaller rows higher up behind it, until no more fit", () => {
    const spots = seatFans(2001, 300, 165);
    const rows = [...new Set(spots.map((spot) => spot.row))];
    expect(rows.length).toBeGreaterThan(2);
    expect(spots.length).toBeLessThan(2001);
    for (const row of rows.slice(1)) {
      const [ahead, behind] = [row - 1, row].map((r) => spots.find((spot) => spot.row === r)!);
      expect(behind.y).toBeLessThan(ahead.y);
      expect(behind.scale).toBeLessThanOrEqual(ahead.scale);
    }
  });

  it("draws every look the same size, lit, flaring and turned down", () => {
    for (const looks of Object.values(FAN_LOOKS)) {
      expect(new Set(looks.map((pixels) => pixels.join())).size).toBe(6);
      for (const pixels of looks) {
        expect(pixels).toHaveLength(FAN_HEIGHT);
        expect(pixels.every((row) => row.length === FAN_WIDTH && /^[.sehcra]+$/.test(row))).toBe(true);
      }
    }
  });

  it("carries several lightstick colors in every era, the era's own among them", () => {
    for (const era of ERAS) {
      const { fans, backdrop } = sceneFor(era);
      expect(new Set(fans.map((tint) => tint.c)).size, era.slug).toBeGreaterThanOrEqual(5);
      expect(fans.every((tint) => contrast(tint.c, tint.s) >= 3), era.slug).toBe(true);
      expect(fans.map((tint) => tint.c)).toContain("#FF7AC6");
      expect(backdrop.glow === fans[0].c || contrast(fans[0].c, fans[0].s) > contrast(backdrop.glow, fans[0].s), era.slug).toBe(true);
    }
  });

  it("follows her mood: sways together, jumps out of step, and stands still asleep", () => {
    const steps = Array.from({ length: 12 }, (_, step) => step);
    expect(steps.every((step) => crowdPose("idle", 0, step).lean === crowdPose("idle", 5, step).lean)).toBe(true);
    expect(new Set(steps.map((step) => crowdPose("idle", 0, step).lean))).toEqual(new Set([-1, 0, 1]));
    expect(steps.some((step) => crowdPose("sing", 0, step).lift > 0)).toBe(true);
    expect(crowdPose("cheer", 0, 0).lift).not.toBe(crowdPose("cheer", 1, 0).lift);
    expect(steps.every((step) => crowdPose("sleep", step, step).lift === 0 && crowdPose("sleep", step, step).lean === 0)).toBe(true);
    expect([crowdPose("idle", 0, 0), crowdPose("cheer", 0, 0), crowdPose("sleep", 0, 0)].map((pose) => pose.light)).toEqual(["rest", "bright", "dim"]);
  });

  it("keeps its lights up and bounces through idle and song in an encore, but lets her sleep", () => {
    const steps = Array.from({ length: 12 }, (_, step) => step);
    for (const mood of ["idle", "sing"] as const) {
      const poses = steps.map((step) => crowdPose(mood, 0, step, true));
      expect(poses.every((pose) => pose.light === "bright"), mood).toBe(true);
      expect(poses.some((pose) => pose.lift > 0), mood).toBe(true);
    }
    for (const mood of ["cheer", "thanks", "sleep"] as const) {
      expect(steps.map((step) => crowdPose(mood, 1, step, true)), mood).toEqual(steps.map((step) => crowdPose(mood, 1, step)));
    }
  });
});

describe("member emblems", () => {
  it("gives every member her own, small and large, in colors that show on every era's field", () => {
    for (const [emblems, size] of [[EMBLEMS, 9], [LARGE_EMBLEMS, 24]] as const) {
      expect(Object.keys(emblems).sort()).toEqual([...CREWS[DEFAULT_ERA]].sort());
      expect(new Set(Object.values(emblems).map((pixels) => pixels.join())).size).toBe(4);
      for (const pixels of Object.values(emblems)) {
        expect(pixels).toHaveLength(size);
        expect(pixels.every((row) => row.length === size && /^[.omdgp]+$/.test(row))).toBe(true);
      }
    }
    for (const era of ERAS) {
      const { emblem, backdrop } = sceneFor(era);
      expect(contrast(emblem.m, backdrop.a), era.slug).toBeGreaterThanOrEqual(1.3);
    }
  });
});

describe("stage gifts", () => {
  const members = CREWS[DEFAULT_ERA];
  const moment = { letters: 1, napping: false, now: new Date(2026, 5, 10).getTime() };

  it("draws every gift for every member 16 pixels square, in the tint's letters", () => {
    for (const member of members) {
      for (const id of GIFT_IDS) {
        for (const pixels of [giftPixels(id, member), shelfPixels(id, member, { ...moment, letters: 50, napping: true })]) {
          expect(pixels, `${id} for ${member}`).toHaveLength(16);
          expect(pixels.every((row) => /^[.omdgp]{16}$/.test(row)), `${id} for ${member}`).toBe(true);
        }
      }
    }
  });

  it("differs by member only on the towel", () => {
    for (const id of GIFT_IDS) {
      expect(new Set(members.map((member) => giftPixels(id, member).join())).size).toBe(id === "slogan" ? members.length : 1);
    }
  });

  it("piles letters up at 5, 20 and 50", () => {
    const pile = (letters: number) => shelfPixels("letter", "winter", { ...moment, letters });
    expect(new Set([1, 5, 20, 50].map(pile)).size).toBe(4);
    expect(pile(4)).toBe(pile(1));
    expect(pile(19)).toBe(pile(5));
    expect(pile(49)).toBe(pile(20));
    expect(pile(500)).toBe(pile(50));
  });

  it("shuts the plush's eyes while she naps, and for a blink now and then", () => {
    expect(shelfPixels("plush", "winter", { ...moment, napping: true })).not.toBe(shelfPixels("plush", "winter", moment));
    const blinks = Array.from({ length: 600 }, (_, i) => isBlinking(i * 100)).filter(Boolean).length;
    expect(blinks).toBeGreaterThan(0);
    expect(blinks).toBeLessThan(30);
  });

  it("lights the candle on her birthday and debut day, by the local date, and on no other", () => {
    const lit = (member: string, month: number, day: number) => isCandleLit(member, new Date(2027, month - 1, day, 23, 30).getTime());
    expect(lit("karina", 4, 11)).toBe(true);
    expect(lit("winter", 1, 1)).toBe(true);
    expect(lit("giselle", 10, 30)).toBe(true);
    expect(lit("ningning", 10, 23)).toBe(true);
    expect(lit("winter", 4, 11)).toBe(false);
    for (const member of members) {
      expect(lit(member, 11, 17)).toBe(true);
      const days = Array.from({ length: 365 }, (_, i) => isCandleLit(member, new Date(2027, 0, 1 + i, 12).getTime())).filter(Boolean);
      expect(days).toHaveLength(2);
    }
    const birthday = { ...moment, now: new Date(2027, 0, 1, 9).getTime() };
    expect(shelfPixels("cake", "winter", birthday)).not.toBe(shelfPixels("cake", "winter", moment));
  });

  it("has an outline that shows on the main color in every era", () => {
    for (const era of ERAS) {
      const { tint } = sceneFor(era);
      expect(contrast(tint.o, tint.m), era.slug).toBeGreaterThanOrEqual(2);
      expect(contrast(tint.o, tint.p), era.slug).toBeGreaterThanOrEqual(7);
    }
  });
});

describe("stage photocards", () => {
  it("has a page for every era, printed in an ink that reads on its plate", () => {
    expect(ALBUM.map((page) => page.era)).toEqual(ERAS.map((era) => era.slug));
    expect(Object.keys(MOTIFS)).toEqual(ERAS.map((era) => era.slug));
    for (const page of ALBUM) {
      expect(contrast(page.ink, page.plate), page.era).toBeGreaterThanOrEqual(7);
      expect(page.motif).toMatch(/^M/);
      expect(new Set(page.prism).size, page.era).toBe(6);
      expect(page.prism[0]).toBe(BACKDROPS[page.era].glow);
      expect(page.title).not.toContain("aespa");
    }
  });

  it("shows her standing, then singing, then cheering", () => {
    expect(CARDS.map((card) => card.frame)).toEqual([LOOPS.idle.frames[0], expect.any(Number), expect.any(Number)]);
    expect(LOOPS.sing.frames).toContain(CARDS[1].frame);
    expect(LOOPS.cheer.frames).toContain(CARDS[2].frame);
  });

  it("closes in on her head and shoulders without leaving the frame, and steps back for an outline", () => {
    for (const { left } of CARDS) {
      expect(left).toBeGreaterThanOrEqual(0);
      expect(left + CLOSE_UP.width).toBeLessThanOrEqual(FRAME_WIDTH);
    }
    expect(CLOSE_UP.top + CLOSE_UP.height).toBeLessThanOrEqual(FRAME_HEIGHT);
    expect(CLOSE_UP.width * STEP_BACK).toBeLessThanOrEqual(FRAME_WIDTH);
    expect(Number.isInteger(CLOSE_UP.width * STEP_BACK) && Number.isInteger(CLOSE_UP.height * STEP_BACK)).toBe(true);
  });
});

describe("stage progress on the page", () => {
  const html = stageHtml({ cspSource: "vscode-resource:", nonce: "n", scriptUri: "s", spritesUri: "p", fontUri: "f" });

  it("names every control that shows no text of its own", () => {
    for (const [button, attributes, text] of html.matchAll(/<button([^>]*)>(.*?)<\/button>/g)) {
      // The bar and the tray's buttons are named by the page when it fills them in.
      const filledIn = /id="(bar|cards|era)"/.test(attributes);
      expect(filledIn || /aria-label="[^"]+"/.test(attributes), button + text).toBe(true);
    }
    expect(html).toMatch(/<dialog id="tray" aria-labelledby="recipient">/);
    expect(html).toMatch(/<dialog id="binder" aria-labelledby="heading">/);
    expect(html).toMatch(/id="bar" aria-expanded="false" aria-controls="tray"/);
  });

  it("fills the bar in a color that shows on the plate in every era", () => {
    for (const era of ERAS) {
      const { accent, plate } = sceneFor(era);
      expect(contrast(accent, plate), era.slug).toBeGreaterThanOrEqual(3);
    }
  });

  it("drops the shelf, then the crowd, then the bar on a short view, and keeps less room below her each time", () => {
    const step = (id: string) => {
      const [, height, below] = html.match(new RegExp(`@media \\(min-height:(\\d+)px\\)\\{body\\{--below:calc\\((\\d+)px[^}]*\\}[^@]*#${id}[,{]`))!.map(Number);
      return { height, below };
    };
    const [bar, crowd, shelf] = ["my", "pit", "shelf"].map(step);
    expect(shelf.height).toBeGreaterThan(crowd.height);
    expect(crowd.height).toBeGreaterThan(bar.height);
    // At each step's own height she still stands at her smallest or larger.
    for (const { height, below } of [bar, crowd]) {
      expect(height - below * 2).toBeGreaterThanOrEqual(FRAME_HEIGHT);
    }
    // The shelf's step also keeps at least 48px for the crowd.
    expect(shelf.height - (shelf.below + 48) * 2).toBeGreaterThanOrEqual(FRAME_HEIGHT);
  });

  it("makes her a button with a name", () => {
    expect(html).toMatch(/<button type="button" id="crew" aria-label="[^"]+">/);
  });

  it("calls the level LV and names no other", () => {
    expect(html).not.toMatch(/\bMY\b/);
  });

  it("stills its animations under reduced motion", () => {
    expect(html).toContain("@media (prefers-reduced-motion:reduce)");
    expect(html).toMatch(/@media \(prefers-reduced-motion:reduce\)\{[^@]*#encore\{animation:none\}/);
  });

  it("has an encore sign, down until there is one, and hurries the beams only while she is awake", () => {
    expect(html).toMatch(/<p id="encore" hidden><b>ENCORE<\/b><span id="remaining"><\/span><\/p>/);
    expect(html).toContain("body[data-encore]:not([data-mood=sleep]){--pace:");
    expect(html.match(/animation-duration:calc\(\d+s\*var\(--pace,1\)\)/g)).toHaveLength(2);
  });
});

describe("stage contributions", () => {
  const contributes = pkg.contributes;

  it("connects Claude Code by command only, and ships the hook it installs", () => {
    expect(contributes.commands.map((c) => c.command)).toEqual(expect.arrayContaining(["aespaBuddy.connectClaude", "aespaBuddy.disconnectClaude"]));
    expect(contributes.configuration.properties["aespaBuddy.claude.enabled"].default).toBe(true);
    expect(contributes.configuration.properties["aespaBuddy.claude.scope"]).toMatchObject({ default: "all", enum: ["all", "workspace"] });
    expect(existsSync(resolve(ROOT, "claude-hook/hook.py"))).toBe(true);
    expect(readFileSync(resolve(ROOT, ".vscodeignore"), "utf8")).not.toMatch(/claude-hook|\.py/);
  });

  it("has a control on the page for every era move, each backed by a contributed command", () => {
    const html = stageHtml({ cspSource: "vscode-resource:", nonce: "n", scriptUri: "s", spritesUri: "p", fontUri: "f" });
    const commands = pkg.contributes.commands.map((c) => c.command);
    for (const [move, command] of Object.entries(ERA_COMMANDS)) {
      expect(html).toContain(`data-era="${move}"`);
      expect(commands).toContain(command);
    }
    expect(isEraMove("next")).toBe(true);
    expect(isEraMove("toString")).toBe(false);
  });

  it("is on once installed, and its view shows only while the setting is on", () => {
    expect(contributes.configuration.properties["aespaBuddy.enabled"].default).toBe(true);
    expect(contributes.configuration.properties["aespaBuddy.followTheme"].default).toBe(true);
    expect(contributes.configuration.properties["aespaBuddy.statusBar"].default).toBe(true);
    expect(contributes.views["aespa-buddy"]).toEqual([{ type: "webview", id: "aespaBuddy.stage", name: "Stage", when: "config.aespaBuddy.enabled" }]);
  });

  it("keeps every command and setting under its own name, and depends on no other extension", () => {
    expect(contributes.commands.every((c) => c.command.startsWith("aespaBuddy.") && c.category === "aespa Buddy")).toBe(true);
    expect(Object.keys(contributes.configuration.properties).every((key) => key.startsWith("aespaBuddy."))).toBe(true);
    expect(pkg).not.toHaveProperty("extensionDependencies");
    expect(pkg).not.toHaveProperty("extensionPack");
  });

  it("has show, toggle and reset commands, and sits in the secondary side bar so it never takes the Explorer's place", () => {
    expect(contributes.commands.map((c) => c.command)).toEqual(expect.arrayContaining(["aespaBuddy.show", "aespaBuddy.toggle", "aespaBuddy.resetProgress"]));
    expect(Object.keys(contributes.viewsContainers)).toEqual(["secondarySidebar"]);
    const [container] = contributes.viewsContainers.secondarySidebar;
    expect(container).toMatchObject({ id: "aespa-buddy", title: "aespa Buddy" });
    expect(existsSync(resolve(ROOT, container.icon))).toBe(true);
  });
});
