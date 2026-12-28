/** The fan's side of the stage: the level bar, her shelf, the crowd, the gift tray and the way into the binder. */
import type { AlbumPage } from "../album.js";
import { CARD_COUNT, cardsEarned } from "../cards.js";
import { fansAt } from "../crowd.js";
import { GIFTS, GIFT_IDS, type GiftId } from "../gifts.js";
import { balance, encoreMinutes, levelAt, levelProgress, news, shelfOf, standing, type Membership } from "../membership.js";
import type { Mood } from "../mood.js";
import { SPARKLE, giftPixels, type Tint } from "../pixels.js";
import type { Scene } from "../scene.js";
import { drawCard, mountBinder, openBinder, refreshBinder } from "./cards.js";
import { mountCrowd } from "./crowd.js";
import { element, make, showOnce, still } from "./dom.js";
import { burst, carry, middleOf, type Point } from "./flight.js";
import { drawPixels } from "./pixels.js";
import { mountShelf } from "./shelf.js";

const SPARKLES = 10;
/** How far down her frame a gift reaches her, clear of her face. */
const HANDS = 0.82;

/** What the page keeps while its view is hidden, to tell what happened meanwhile. */
export interface Seen {
  /** Lifetime streams it last showed. */
  earned: number;
  /** Photocards it last knew of. */
  cards: number;
  /** Whether a photocard came in unseen and the binder has not been opened since. */
  newCard: boolean;
}

export interface ProgressHost {
  /** Ask the extension to give whoever is on stage a gift. */
  give(gift: GiftId): void;
  /** Make her cheer, and the crowd with her. */
  cheer(): void;
  /** Make her hold a gift to her chest and thank you, the crowd jumping with her. */
  thank(): void;
  lastSeen(): Seen | undefined;
  see(seen: Seen): void;
}

export interface Progress {
  setAlbum(album: readonly AlbumPage[]): void;
  setScene(scene: Scene): void;
  setMember(member: string): void;
  setMembership(next: Membership): void;
  draw(mood: Mood, now: number): void;
}

export function mountProgress(host: ProgressHost): Progress {
  const my = element("my");
  const bar = element<HTMLButtonElement>("bar");
  const cards = element<HTMLButtonElement>("cards");
  const tray = element<HTMLDialogElement>("tray");
  const binder = element<HTMLDialogElement>("binder");
  const tiles = new Map(GIFT_IDS.map((id) => [id, make("button", "tile")]));
  const crowd = mountCrowd();
  const shelf = mountShelf();
  let album: readonly AlbumPage[] = [];
  let scene: Scene | undefined;
  let member = "";
  let membership: Membership | undefined;
  let newCard = false;
  /** Minutes left of the encore, as the page shows it. */
  let encore = 0;
  /** Gifts on their way to the shelf of whoever is on stage. It shows them once the last has landed. */
  const flying = new Set<GiftId>();

  function showBar(earned: number, streams: number): void {
    const level = levelAt(earned);
    element("level").textContent = `LV ${level}`;
    element("fill").style.setProperty("--progress", String(levelProgress(earned)));
    element("balance").textContent = streams.toLocaleString();
    bar.title = `${streams.toLocaleString()} streams to give`;
    bar.setAttribute("aria-label", `LV ${level}, ${bar.title}. Gifts`);
    my.hidden = false;
    crowd.setFans(fansAt(level));
  }

  /** Put the encore's sign up, with its minutes left, or take it down. */
  function showEncore(minutes: number): void {
    const sign = element("encore");
    if (minutes === encore) {
      return;
    }
    encore = minutes;
    sign.hidden = minutes === 0;
    element("remaining").textContent = `${minutes}m`;
    document.body.toggleAttribute("data-encore", minutes > 0);
  }

  function showCards({ earned, minutes }: Membership): void {
    const count = cardsEarned(minutes);
    element("collected").textContent = `${count}/${CARD_COUNT}`;
    cards.toggleAttribute("data-new", newCard);
    cards.setAttribute("aria-label", `Cards ${count}/${CARD_COUNT}${newCard ? ", one is new" : ""}`);
    host.see({ earned, cards: count, newCard });
  }

  function showShelf(): void {
    if (scene && membership && flying.size === 0) {
      shelf.show(member, shelfOf(membership, member), scene.tint);
    }
  }

  /** Bring the tray up to date in place, so the button that was pressed keeps the focus. */
  function showTray(): void {
    if (!scene || !membership) {
      return;
    }
    element("recipient").textContent = `For ${member}`;
    element("purse").textContent = `${balance(membership).toLocaleString()} streams`;
    for (const [id, tile] of tiles) {
      const { name, price, level } = GIFTS[id];
      const state = standing(membership, member, id);
      const note = { ready: String(price), short: String(price), owned: "given", locked: `LV ${level}` }[state];
      const spoken = { ready: `${price} streams`, short: `${price} streams, not enough yet`, owned: "given", locked: `opens at LV ${level}` }[state];
      tile.setAttribute("aria-disabled", String(state !== "ready"));
      tile.setAttribute("aria-label", `${name}, ${spoken}`);
      tile.replaceChildren(drawPixels(giftPixels(id, member), scene.tint), note);
    }
  }

  /** Describe the gift under the pointer or the focus. */
  function describe(id: GiftId): void {
    element("line").replaceChildren(make("b", "", GIFTS[id].name), ` ${GIFTS[id].line}`);
  }

  /** Put the shelf out of sight while the tray would cut it in half. */
  function clearShelf(): void {
    const list = element("shelf");
    list.toggleAttribute("data-cut", tray.open && tray.getBoundingClientRect().top < list.getBoundingClientRect().bottom);
  }

  function closeTray(): void {
    tray.close();
    clearShelf();
    bar.setAttribute("aria-expanded", "false");
  }

  /** Say what was earned since this page was last shown, then fill the bar to where it is now. */
  function catchUp(now: Membership, seen: number): void {
    showBar(seen, balance(now));
    const line = make("span", "", `+${(now.earned - seen).toLocaleString()} since you last looked`);
    line.id = "since";
    showOnce(my, line, () => {
      const { earned } = membership ?? now;
      showBar(earned, balance(membership ?? now));
      if (levelAt(earned) > levelAt(seen)) {
        host.cheer();
      }
    });
  }

  /** Turn a new card over near the bar, then send it to the Cards button. */
  function collect(card: HTMLElement): void {
    const flight = make("div", "earned", make("div", "turn", make("span", "back", "æ"), card));
    showOnce(document.body, flight);
    const to = cards.getBoundingClientRect();
    // A view too short for the bar has nowhere to send it, so there it fades where it is.
    if (to.width > 0) {
      // Its offsets are where it lies at rest, whatever the animation is doing to it.
      flight.style.setProperty("--to-x", `${to.left + to.width / 2 - flight.offsetLeft - flight.offsetWidth / 2}px`);
      flight.style.setProperty("--to-y", `${to.top + to.height / 2 - flight.offsetTop - flight.offsetHeight / 2}px`);
    }
  }

  /** Carry a gift from the tray up to her and down to its place on her shelf. */
  async function present(id: GiftId, to: string, from: Point, tint: Tint): Promise<void> {
    const gift = drawPixels(giftPixels(id, to), tint);
    gift.classList.add("gift");
    const her = element("spot").getBoundingClientRect();
    const hands = { x: her.left + her.width / 2, y: her.top + her.height * HANDS };
    const place = shelf.place(id);
    flying.add(id);
    await carry(gift, from, hands, place.offsetParent ? middleOf(place) : undefined, () => {
      if (member !== to) {
        return;
      }
      host.thank();
      if (GIFTS[id].keepsake) {
        burst(
          Array.from({ length: SPARKLES }, () => drawPixels(SPARKLE, tint)),
          hands,
          her.width * 0.45,
        );
      }
    });
    flying.delete(id);
    showShelf();
    if (member === to) {
      shelf.land(id);
    }
  }

  function react(before: Membership, after: Membership): void {
    const { streams, levelUp, gift, card } = news(before, after);
    if (streams > 0 && !still) {
      showOnce(bar, make("span", "gain", `+${streams}`));
    }
    // A gift from another window may be for someone else, or come with the tray shut; then there is nothing to carry.
    const carried = gift !== undefined && scene !== undefined && gift.member === member && tray.open && !still;
    if (carried) {
      void present(gift.id, member, middleOf(tiles.get(gift.id)!), scene!.tint);
    }
    if (gift) {
      closeTray();
    }
    const page = card && album.find(({ era }) => era === card.era);
    if (card && page) {
      if (binder.open) {
        newCard = true;
      } else {
        collect(drawCard(page, card.member, card.stars));
      }
    }
    // A carried gift gets its thanks when it reaches her.
    if (gift && !carried && gift.member === member) {
      host.thank();
    } else if (levelUp || card) {
      host.cheer();
    }
  }

  for (const [id, tile] of tiles) {
    tile.type = "button";
    tile.title = GIFTS[id].line;
    tile.setAttribute("aria-description", GIFTS[id].line);
    tile.addEventListener("click", () => {
      if (tile.getAttribute("aria-disabled") !== "true") {
        host.give(id);
      }
    });
    tile.addEventListener("pointerenter", () => describe(id));
    tile.addEventListener("focus", () => describe(id));
  }
  element("gifts").append(...tiles.values());
  bar.addEventListener("click", () => {
    if (tray.open) {
      closeTray();
      return;
    }
    showTray();
    tray.show();
    clearShelf();
    tiles.get("letter")!.focus();
    bar.setAttribute("aria-expanded", "true");
  });
  tray.querySelector(".close")!.addEventListener("click", closeTray);
  addEventListener("keydown", (event) => {
    // The binder opens over the tray and closes itself on Escape.
    if (event.key === "Escape" && tray.open && !binder.open) {
      closeTray();
    }
  });
  cards.addEventListener("click", () => {
    if (scene && membership) {
      newCard = false;
      showCards(membership);
      openBinder(album, membership, scene.crew);
    }
  });
  mountBinder();
  addEventListener("resize", clearShelf);

  return {
    setAlbum(next) {
      album = next;
    },
    setScene(next) {
      scene = next;
      document.body.style.setProperty("--accent", next.accent);
      crowd.setTints(next.fans);
      showShelf();
      showTray();
    },
    setMember(next) {
      member = next;
      // A gift still in the air was for someone else, and is on her shelf already.
      flying.clear();
      document.querySelectorAll(".gift").forEach((gift) => gift.remove());
      showShelf();
      showTray();
    },
    setMembership(next) {
      const before = membership;
      const seen = host.lastSeen();
      membership = next;
      if (before) {
        showBar(next.earned, balance(next));
        react(before, next);
      } else {
        newCard = seen !== undefined && (seen.newCard || cardsEarned(next.minutes) > seen.cards);
        if (seen !== undefined && next.earned > seen.earned) {
          catchUp(next, seen.earned);
        } else {
          showBar(next.earned, balance(next));
        }
      }
      showCards(next);
      if (binder.open && scene && JSON.stringify(before?.minutes) !== JSON.stringify(next.minutes)) {
        refreshBinder(album, next, scene.crew);
      }
      showShelf();
      showTray();
    },
    draw(mood, now) {
      showEncore(membership ? encoreMinutes(membership, Date.now()) : 0);
      crowd.draw(mood, encore > 0, now);
      shelf.draw(mood);
    },
  };
}
