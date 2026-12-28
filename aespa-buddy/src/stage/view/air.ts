/** What is in the air around her: her emblem glowing behind her, small ones drifting up, and notes while she sings. */
import { EMBLEMS, LARGE_EMBLEMS } from "../emblems.js";
import { NOTE, type Tint } from "../pixels.js";
import { element } from "./dom.js";
import { drawPixels, paint } from "./pixels.js";

/** The page's styles place this many of each. */
const DRIFTING = 4;

export function showAir(member: string, tint: Tint): void {
  paint(element<HTMLCanvasElement>("emblem"), LARGE_EMBLEMS[member], tint);
  const drifting = Array.from({ length: DRIFTING }, () => drawPixels(EMBLEMS[member], tint));
  const notes = Array.from({ length: DRIFTING }, () => {
    const note = drawPixels(NOTE, tint);
    note.classList.add("note");
    return note;
  });
  element("air").replaceChildren(...drifting, ...notes);
}
