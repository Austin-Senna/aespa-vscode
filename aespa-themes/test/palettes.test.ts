import { describe, expect, it } from "vitest";
import { apca, contrast, isHex, luminance } from "../src/color.js";
import { eras } from "../src/eras/index.js";
import { deriveAnsi } from "../src/ansi.js";
import { deltaE, hexToOklch } from "../src/oklch.js";

const AA = 4.5;
const LARGE = 3;
/** Chroma ceilings. The status bar (`brand`) is exempt: it is where the era is loud. */
const SYNTAX_CHROMA = 0.14;
const ACCENT_CHROMA = 0.15;
/**
 * OKLab distance floors between roles that sit next to each other in code.
 * Catppuccin Mocha's and One Dark's closest pairs measure 0.09 and 0.10.
 * Property is a deliberately quiet tint, so it gets a lower floor.
 */
const ROLE_DISTANCE = 0.07;
const PROPERTY_DISTANCE = 0.04;
const ACCENT_DISTANCE = 0.04;
const CORE_ROLES = ["keyword", "storage", "string", "number", "function", "type", "variable", "comment"] as const;

describe.each(eras.map((era) => [era.slug, era] as const))("%s palette", (_slug, era) => {
  it("has unique slug and label", () => {
    expect(eras.filter((e) => e.slug === era.slug)).toHaveLength(1);
    expect(eras.filter((e) => e.label === era.label)).toHaveLength(1);
  });

  it("uses valid hex everywhere", () => {
    const values = [
      ...Object.values(era.seed),
      ...Object.values(era.bg),
      ...Object.values(era.surface),
      era.border,
      ...Object.values(era.fg),
      era.accent,
      era.accent2,
      era.brand,
      ...(era.brandText ? [era.brandText] : []),
      ...Object.values(era.syntax),
      ...Object.values(era.status),
      ...Object.values(era.ansi ?? {}),
    ];
    for (const v of values) {
      expect(isHex(v), v).toBe(true);
    }
  });

  it("orders backgrounds by depth", () => {
    // Luminance runs base > mantle > crust in both modes; surfaces step away from base
    // toward the foreground, so lighter on dark and darker on light.
    expect(luminance(era.bg.base)).toBeGreaterThanOrEqual(luminance(era.bg.mantle));
    expect(luminance(era.bg.mantle)).toBeGreaterThanOrEqual(luminance(era.bg.crust));
    const sign = era.type === "dark" ? 1 : -1;
    const l = (hex: string) => sign * luminance(hex);
    expect(l(era.surface.s2)).toBeGreaterThan(l(era.surface.s1));
    expect(l(era.surface.s1)).toBeGreaterThan(l(era.surface.s0));
    expect(l(era.surface.s0)).toBeGreaterThan(l(era.bg.base));
  });

  it.each(Object.entries(era.syntax).filter(([k]) => k !== "comment"))("syntax.%s clears AA on the editor", (_k, hex) => {
    expect(contrast(hex, era.bg.base)).toBeGreaterThanOrEqual(AA);
  });

  it("comment and muted clear 3:1 on the editor", () => {
    expect(contrast(era.syntax.comment, era.bg.base)).toBeGreaterThanOrEqual(LARGE);
    expect(contrast(era.fg.muted, era.bg.base)).toBeGreaterThanOrEqual(LARGE);
  });

  it("text and subtext clear AA on every background", () => {
    for (const bg of [era.bg.base, era.bg.mantle, era.bg.crust, era.surface.s0, era.surface.s1]) {
      expect(contrast(era.fg.text, bg)).toBeGreaterThanOrEqual(AA);
      expect(contrast(era.fg.subtext, bg)).toBeGreaterThanOrEqual(AA);
    }
  });

  it("status colors clear AA on the editor", () => {
    for (const hex of Object.values(era.status)) {
      expect(contrast(hex, era.bg.base)).toBeGreaterThanOrEqual(AA);
    }
  });

  it("accent clears 3:1 on chrome backgrounds", () => {
    for (const bg of [era.bg.base, era.bg.mantle, era.bg.crust]) {
      expect(contrast(era.accent, bg)).toBeGreaterThanOrEqual(LARGE);
      expect(contrast(era.accent2, bg)).toBeGreaterThanOrEqual(LARGE);
    }
  });

  it("clears APCA floors: text 75, syntax 60, comment 45", () => {
    const lc = (hex: string) => Math.abs(apca(hex, era.bg.base));
    expect(lc(era.fg.text)).toBeGreaterThanOrEqual(75);
    for (const [k, hex] of Object.entries(era.syntax)) {
      if (k === "comment") {
        expect(lc(hex), k).toBeGreaterThanOrEqual(45);
      } else {
        expect(lc(hex), k).toBeGreaterThanOrEqual(60);
      }
    }
    for (const [k, hex] of Object.entries(era.status)) {
      expect(lc(hex), k).toBeGreaterThanOrEqual(60);
    }
  });

  it("keeps syntax and accent chroma under the ceilings", () => {
    for (const [k, hex] of Object.entries(era.syntax)) {
      expect(hexToOklch(hex).c, k).toBeLessThanOrEqual(SYNTAX_CHROMA + 0.002);
    }
    expect(hexToOklch(era.accent).c, "accent").toBeLessThanOrEqual(ACCENT_CHROMA + 0.002);
    expect(hexToOklch(era.accent2).c, "accent2").toBeLessThanOrEqual(ACCENT_CHROMA + 0.002);
  });

  it("keeps the two accents distinguishable", () => {
    // They tell the primary cursor from secondary cursors and the first two Git graph lanes apart.
    expect(deltaE(era.accent, era.accent2)).toBeGreaterThanOrEqual(ACCENT_DISTANCE);
  });

  it("keeps syntax roles far enough apart to tell them apart", () => {
    for (let i = 0; i < CORE_ROLES.length; i++) {
      for (let j = i + 1; j < CORE_ROLES.length; j++) {
        const [a, b] = [CORE_ROLES[i], CORE_ROLES[j]];
        expect(deltaE(era.syntax[a], era.syntax[b]), `${a} vs ${b}`).toBeGreaterThanOrEqual(ROLE_DISTANCE);
      }
    }
    for (const role of CORE_ROLES) {
      expect(deltaE(era.syntax.property, era.syntax[role]), `property vs ${role}`).toBeGreaterThanOrEqual(PROPERTY_DISTANCE);
    }
  });

  it("ANSI magenta and cyan look like magenta and cyan", () => {
    const ansi = deriveAnsi(era);
    const dist = (h: number, target: number) => {
      const d = Math.abs(h - target) % 360;
      return d > 180 ? 360 - d : d;
    };
    for (const [name, target] of [["magenta", 330], ["brightMagenta", 330], ["cyan", 200], ["brightCyan", 200]] as const) {
      expect(dist(hexToOklch(ansi[name]).h, target), name).toBeLessThanOrEqual(35);
    }
  });

  it("ANSI colors clear the terminal's 4.5 floor except black", () => {
    const ansi = deriveAnsi(era);
    for (const [name, hex] of Object.entries(ansi)) {
      if (name === "black" && era.type === "dark") {
        continue;
      }
      expect(contrast(hex, era.bg.base), name).toBeGreaterThanOrEqual(AA);
    }
  });
});
