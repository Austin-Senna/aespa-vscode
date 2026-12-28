/** Photocards and the binder that holds them: matte for one star, foil for two, holographic for three, and a silhouette until earned. */
import type { AlbumPage } from "../album.js";
import { CARDS, CARD_COUNT, CLOSE_UP, STEP_BACK, cardMinutes, cardsEarned, starProgress, starsAt } from "../cards.js";
import { CREWS, FRAME_HEIGHT, FRAME_WIDTH } from "../crew.js";
import { EMBLEMS } from "../emblems.js";
import type { Membership } from "../membership.js";
import { element, make } from "./dom.js";
import { drawPixels } from "./pixels.js";

const spritesUri = document.body.dataset.sprites ?? "";

/** The motif's box, as src/icons/glyphs/motifs.ts draws it. */
const MOTIF_BOX = 20;
/** The motif repeats on this grid, in card pixels, every other row shifted by half. */
const MOTIF_PITCH = 24;
const MOTIF_DRAWN = 14;
/** The pattern is a line drawing, so it is drawn finer than the sprite. */
const MOTIF_DETAIL = 3;
const MOTIF_ROOM = { width: 96, height: 128 };

/** The strip of a member in an era's outfit. */
export function loadStrip(era: string, member: string): HTMLImageElement {
  const strip = new Image();
  strip.src = `${spritesUri}/${era}/${member}.png`;
  return strip;
}

/** Her head and shoulders on the card for that star, or, from a step back, only their outline filled with a color. */
function portrait(era: string, member: string, star: number, silhouette?: string): HTMLCanvasElement {
  const { frame, left } = CARDS[star - 1];
  const canvas = make("canvas", "portrait");
  canvas.width = CLOSE_UP.width * (silhouette ? STEP_BACK : 1);
  canvas.height = CLOSE_UP.height * (silhouette ? STEP_BACK : 1);
  const margin = (canvas.width - CLOSE_UP.width) / 2;
  const strip = loadStrip(era, member);
  strip.addEventListener("load", () => {
    const context = canvas.getContext("2d")!;
    context.drawImage(strip, frame * FRAME_WIDTH, 0, FRAME_WIDTH, FRAME_HEIGHT, margin - left, margin / 2 - CLOSE_UP.top, FRAME_WIDTH, FRAME_HEIGHT);
    if (silhouette) {
      context.globalCompositeOperation = "source-in";
      context.fillStyle = silhouette;
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
  });
  return canvas;
}

function motif({ motif, ink }: AlbumPage): HTMLCanvasElement {
  const canvas = make("canvas", "motif");
  canvas.width = MOTIF_ROOM.width * MOTIF_DETAIL;
  canvas.height = MOTIF_ROOM.height * MOTIF_DETAIL;
  const context = canvas.getContext("2d")!;
  const path = new Path2D(motif);
  const scale = (MOTIF_DRAWN / MOTIF_BOX) * MOTIF_DETAIL;
  context.fillStyle = ink;
  for (let row = 0; row * MOTIF_PITCH < MOTIF_ROOM.height; row++) {
    for (let x = row % 2 ? -MOTIF_PITCH / 2 : 0; x < MOTIF_ROOM.width; x += MOTIF_PITCH) {
      context.setTransform(scale, 0, 0, scale, x * MOTIF_DETAIL, row * MOTIF_PITCH * MOTIF_DETAIL);
      context.fill(path);
    }
  }
  return canvas;
}

/** An earned card. `star` counts from 1. */
export function drawCard(page: AlbumPage, member: string, star: number): HTMLElement {
  const print = make("span", "print", drawPixels(EMBLEMS[member], page.ink), member);
  const card = make("span", "card", make("span", "face", ...(star > 1 ? [motif(page)] : []), portrait(page.era, member, star), print));
  card.dataset.stars = String(star);
  const colors = { a: page.a, b: page.b, "card-ink": page.ink, "card-plate": page.plate, foil: page.foil.join(), prism: page.prism.join(), glint: page.prism[0], sheen: ["#fff", ...page.prism.slice(1, -1), "#fff"].join() };
  for (const [name, value] of Object.entries(colors)) {
    card.style.setProperty(`--${name}`, value);
  }
  return card;
}

/** Her first card still to come: her silhouette. */
function drawMissing(page: AlbumPage, member: string, ink: string): HTMLElement {
  return make("span", "card missing", make("span", "face", portrait(page.era, member, 1, ink), make("span", "print", drawPixels(EMBLEMS[member], ink), member)));
}

/** A member in an era: her best card, her stars, and how far the next one is. */
function cell(page: AlbumPage, member: string, minutes: number, ink: string): HTMLElement {
  const stars = starsAt(minutes);
  const progress = starProgress(minutes);
  const row = make(
    "span",
    "stars",
    ...CARDS.map((_, i) => {
      const star = drawPixels(EMBLEMS.winter, ink);
      star.classList.toggle("unlit", i >= stars);
      return star;
    }),
  );
  const node = make("div", "cell", stars > 0 ? drawCard(page, member, stars) : drawMissing(page, member, ink), row);
  if (progress !== undefined) {
    const fill = make("i");
    fill.style.setProperty("--progress", String(progress));
    node.append(make("span", "next", fill));
  }
  node.setAttribute("role", "img");
  node.setAttribute("aria-label", `${member}, ${page.title}: ${stars} of ${CARDS.length} stars${progress === undefined ? "" : `, ${Math.floor(progress * 100)}% of the way to the next`}`);
  return node;
}

/** Open the binder at the era on stage. */
/** Draw the binder's heading and pages. Returns the page of the era on stage. */
function fillBinder(album: readonly AlbumPage[], { minutes }: Membership, onStage: string): HTMLElement | undefined {
  element("heading").textContent = `Cards ${cardsEarned(minutes)}/${CARD_COUNT}`;
  const ink = getComputedStyle(document.body).getPropertyValue("--ink");
  const pages = element("pages");
  let current: HTMLElement | undefined;
  pages.replaceChildren(
    ...album.map((page) => {
      const cells = CREWS[page.era].map((member) => cell(page, member, cardMinutes(minutes, page.era, member), ink));
      const section = make("section", "", make("h3", "", page.title), ...cells);
      if (page.era === onStage) {
        current = section;
      }
      return section;
    }),
  );
  return current;
}

export function openBinder(album: readonly AlbumPage[], membership: Membership, onStage: string): void {
  const current = fillBinder(album, membership, onStage);
  element<HTMLDialogElement>("binder").showModal();
  // The pages have nothing to press, so they take the focus themselves, to scroll by keyboard.
  const pages = element("pages");
  pages.focus();
  current?.scrollIntoView({ block: "center" });
}

/** Draw the open binder again from what is saved now, where it is scrolled to. */
export function refreshBinder(album: readonly AlbumPage[], membership: Membership, onStage: string): void {
  const pages = element("pages");
  const { scrollTop } = pages;
  fillBinder(album, membership, onStage);
  pages.scrollTop = scrollTop;
}

export function mountBinder(): void {
  const binder = element<HTMLDialogElement>("binder");
  binder.querySelector("button")!.addEventListener("click", () => binder.close());
  // Its cards are drawn again next time, so closing it lets go of their images.
  binder.addEventListener("close", () => element("pages").replaceChildren());
}
