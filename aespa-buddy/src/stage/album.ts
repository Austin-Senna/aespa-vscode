/** The photocard binder's pages: what the cards of each era are printed with. No vscode or DOM imports here. */
import { BACKDROPS } from "./backdrops.js";
import { ERAS } from "./eras.js";
import { MOTIFS } from "./motifs.js";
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
  /** The era's mark, as an SVG path. */
  motif: string;
}

/** Every era, in release order. */
export const ALBUM: readonly AlbumPage[] = ERAS.map(({ slug, title }) => {
  const backdrop = BACKDROPS[slug];
  const { m, d, p } = tintFor(backdrop);
  return {
    era: slug,
    title,
    a: backdrop.a,
    b: backdrop.b,
    ink: backdrop.ink,
    plate: plateFor(backdrop),
    foil: [m, p, d, m, p, m],
    prism: prismFor(backdrop),
    motif: MOTIFS[slug],
  };
});
