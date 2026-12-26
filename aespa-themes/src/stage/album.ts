/** The photocard binder's pages: what the cards of each era are printed with. No vscode or DOM imports here. */
import { ERA_THEMES, eraTitle } from "../extension/eras.js";
import { GLYPHS } from "../icons/glyphs/motifs.js";
import { BACKDROPS } from "./backdrops.js";
import { plateFor, prismFor, tintFor } from "./tint.js";

export interface AlbumPage {
  era: string;
  title: string;
  /** The card's field, corner to corner. */
  a: string;
  b: string;
  ink: string;
  /** What the printing sits on. */
  plate: string;
  /** The border of a two-star card. */
  foil: readonly string[];
  /** The border and the sheen of a three-star card. */
  prism: readonly string[];
  /** The era's file icon mark, as an SVG path. */
  motif: string;
}

/** Every era, in release order. */
export const ALBUM: readonly AlbumPage[] = ERA_THEMES.map((era) => {
  const backdrop = BACKDROPS[era.slug];
  const { m, d, p } = tintFor(backdrop);
  return {
    era: era.slug,
    title: eraTitle(era),
    a: backdrop.a,
    b: backdrop.b,
    ink: backdrop.ink,
    plate: plateFor(backdrop),
    foil: [m, p, d, m, p, m],
    prism: prismFor(backdrop),
    motif: GLYPHS.find((glyph) => glyph.id === era.slug)!.d,
  };
});
