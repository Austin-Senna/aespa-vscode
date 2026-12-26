/** The eras the stage can show, and which of them it shows now. No vscode or DOM imports here. */
import type { EraMove } from "./moves.js";

export interface Era {
  /** Names its backdrop and its crew's sprites, and with `aespa-` in front its color theme in aespa Themes. */
  slug: string;
  title: string;
  year: number;
}

/** In release order. */
export const ERAS: readonly Era[] = [
  { slug: "black-mamba", title: "Black Mamba", year: 2020 },
  { slug: "next-level", title: "Next Level", year: 2021 },
  { slug: "savage", title: "Savage", year: 2021 },
  { slug: "girls", title: "Girls", year: 2022 },
  { slug: "my-world", title: "MY WORLD", year: 2023 },
  { slug: "drama", title: "Drama", year: 2023 },
  { slug: "armageddon", title: "Armageddon", year: 2024 },
  { slug: "whiplash", title: "Whiplash", year: 2024 },
  { slug: "dirty-work", title: "Dirty Work", year: 2025 },
  { slug: "rich-man", title: "Rich Man", year: 2025 },
  { slug: "lemonade", title: "LEMONADE", year: 2026 },
  { slug: "kiss-n-tell", title: "KISS N TELL", year: 2026 },
];

/** On stage until another is picked. */
export const DEFAULT_ERA = "whiplash";

export function findEra(slug: unknown): Era | undefined {
  return ERAS.find((era) => era.slug === slug);
}

/** The era of a `workbench.colorTheme` value, when it is one of aespa Themes'. */
export function eraOfTheme(colorTheme: string | undefined): Era | undefined {
  return ERAS.find((era) => `aespa-${era.slug}` === colorTheme);
}

export interface EraSources {
  /** The `aespaBuddy.followTheme` setting. */
  followTheme: boolean;
  /** Whether the aespa Themes extension is installed and enabled. */
  hasThemes: boolean;
  /** The `workbench.colorTheme` setting. */
  colorTheme: string | undefined;
  /** The era last picked for the stage itself, as it was saved. */
  saved: unknown;
}

export interface StageEra {
  era: Era;
  /** Whether it is the color theme's, so that changing era means changing the theme. */
  followed: boolean;
}

/** The era on stage: the color theme's while there is one to follow, else the stage's own. */
export function stageEra({ followTheme, hasThemes, colorTheme, saved }: EraSources): StageEra {
  const themed = followTheme && hasThemes ? eraOfTheme(colorTheme) : undefined;
  return themed ? { era: themed, followed: true } : { era: findEra(saved) ?? findEra(DEFAULT_ERA)!, followed: false };
}

/** The era one step along in release order, going round at either end. */
export function stepEra(from: Era, go: Exclude<EraMove, "choose">): Era {
  return ERAS[(ERAS.indexOf(from) + (go === "next" ? 1 : -1) + ERAS.length) % ERAS.length];
}
