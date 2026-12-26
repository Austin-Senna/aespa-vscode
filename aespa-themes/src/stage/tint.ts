/** Works out the colors the page's plates, crowd, gifts and photocards are drawn in, from an era's backdrop. No vscode or DOM imports here. */
import { alpha, contrast, darken, lighten, luminance, mix, readableOn } from "../color.js";
import { hexToOklch, oklch } from "../oklch.js";
import type { Backdrop } from "./backdrops.js";
import type { FanTint, Tint } from "./pixels.js";

/** The outline is never lighter than this, so a drawing has an edge on a pale or mid-toned field too. */
const LINE_LUMINANCE = 0.012;
/** A main color closer to the outline than this is softened, so the features drawn on it still show. */
const MAIN_CONTRAST = 2;

const PLATES = ["#0B0B10", "#FFFFFF"] as const;

/** What text in the backdrop's ink sits on, so it reads whatever is drawn behind. */
export function plateFor({ ink }: Backdrop): string {
  return readableOn(ink, PLATES);
}

export function tintFor({ a, b, glow, ink }: Backdrop): Tint {
  const byLight = [a, b, glow, ink].sort((x, y) => luminance(x) - luminance(y));
  let line = byLight[0];
  while (luminance(line) > LINE_LUMINANCE) {
    line = darken(line, 0.2);
  }
  const paper = lighten(byLight[byLight.length - 1], 0.6);
  const field = hexToOklch(a).c > hexToOklch(b).c ? a : b;
  const main = contrast(field, line) < MAIN_CONTRAST ? mix(field, paper, 0.4) : field;
  return { o: line, m: main, d: mix(main, paper, 0.5), g: glow, p: paper };
}

/** A highlight with less chroma than this has no hue of its own to start a rainbow from. */
const GLOW_CHROMA = 0.03;
const PRISM_STEPS = 6;

/** A rainbow that starts and ends on the era's highlight, for the rarest photocards. */
export function prismFor(backdrop: Backdrop): readonly string[] {
  const { glow } = backdrop;
  const own = hexToOklch(glow);
  const { h } = own.c < GLOW_CHROMA ? hexToOklch(tintFor(backdrop).m) : own;
  const hues = Array.from({ length: PRISM_STEPS - 1 }, (_, i) => oklch(0.82, 0.14, (h + ((i + 1) * 360) / PRISM_STEPS) % 360));
  return [glow, ...hues, glow];
}

/** Lightstick colors every era has, whatever its own. */
const AURORA = { pink: "#FF7AC6", cyan: "#54E3FF", white: "#FFFFFF", violet: "#A98BFF" } as const;
/** A lightstick is at least this bright, so a dark era color still looks lit. */
const LIT_LUMINANCE = 0.2;

/** The fans' tints, one for each lightstick color in the crowd, in the order the first fans carry them. */
export function fanTintsFor(backdrop: Backdrop): readonly FanTint[] {
  const { o, m, g, p } = tintFor(backdrop);
  const body = mix(o, m, 0.1);
  return [g, AURORA.pink, AURORA.cyan, m, AURORA.white, AURORA.violet].map((color) => {
    let light: string = color;
    while (luminance(light) < LIT_LUMINANCE) {
      light = lighten(light, 0.15);
    }
    return { s: body, e: mix(body, g, 0.55), h: mix(o, p, 0.75), c: light, r: lighten(light, 0.65), a: alpha(light, 0.35) };
  });
}

/** The highlight shows on the field only with this much contrast. */
const EMBLEM_CONTRAST = 1.3;

/** What a member's emblem glows in: the era's highlight, or its main color on a field as pale as that. */
export function emblemTintFor(backdrop: Backdrop): Tint {
  const glow = contrast(backdrop.glow, backdrop.a) < EMBLEM_CONTRAST ? tintFor(backdrop).m : backdrop.glow;
  return { o: glow, m: glow, d: alpha(glow, 0.4), g: glow, p: lighten(glow, 0.5) };
}
