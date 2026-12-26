/** Her shelf: a place for every gift, in catalogue order, with an outline where one is still to come. */
import { GIFTS, GIFT_IDS, type GiftId } from "../gifts.js";
import type { Shelf } from "../membership.js";
import type { Mood } from "../mood.js";
import { giftPixels, isBlinking, shelfPixels, type Pixels, type Tint } from "../pixels.js";
import { element, make, still } from "./dom.js";
import { drawPixels, paint } from "./pixels.js";

/** How often to look whether a drawing has changed. */
const LOOK_MS = 100;

interface Prop {
  id: GiftId;
  canvas: HTMLCanvasElement;
  /** What the canvas shows, so it is redrawn only when that changes. */
  shown?: Pixels;
}

export interface ShelfView {
  show(member: string, shelf: Shelf, tint: Tint): void;
  draw(mood: Mood): void;
  /** Where a gift stands, whether or not it is there yet. */
  place(id: GiftId): HTMLElement;
  /** Bounce a gift that has just come down, and let it catch the light. */
  land(id: GiftId): void;
}

export function mountShelf(): ShelfView {
  const list = element("shelf");
  const places = new Map(GIFT_IDS.map((id) => [id, make("li")]));
  let props: readonly Prop[] = [];
  let member = "";
  let letters = 0;
  let tint: Tint | undefined;
  let looked = 0;
  list.append(...places.values());
  for (const place of places.values()) {
    place.addEventListener("animationend", () => place.classList.remove("landed"));
  }

  return {
    show(nextMember, shelf, nextTint) {
      member = nextMember;
      letters = shelf.letters;
      tint = nextTint;
      looked = 0;
      props = GIFT_IDS.filter((id) => (GIFTS[id].keepsake ? shelf.owned.includes(id) : letters > 0)).map((id) => ({ id, canvas: make("canvas", "pixels") }));
      list.hidden = false;
      list.setAttribute("aria-label", `${member}'s shelf`);
      for (const [id, place] of places) {
        const prop = props.find((prop) => prop.id === id);
        place.ariaHidden = String(!prop);
        if (prop) {
          prop.canvas.setAttribute("role", "img");
          prop.canvas.setAttribute("aria-label", GIFTS[id].name);
          place.replaceChildren(prop.canvas, ...(GIFTS[id].keepsake ? [] : [make("b", "", String(letters))]));
        } else {
          const outline = drawPixels(giftPixels(id, member), nextTint.p);
          outline.classList.add("empty");
          place.replaceChildren(outline);
        }
      }
    },
    draw(mood) {
      const now = Date.now();
      if (!tint || now - looked < LOOK_MS) {
        return;
      }
      looked = now;
      const napping = mood === "sleep" || (!still && isBlinking(now));
      for (const prop of props) {
        const pixels = shelfPixels(prop.id, member, { letters, napping, now });
        if (pixels !== prop.shown) {
          prop.shown = pixels;
          paint(prop.canvas, pixels, tint);
        }
      }
    },
    place: (id) => places.get(id)!,
    land: (id) => places.get(id)!.classList.add("landed"),
  };
}
