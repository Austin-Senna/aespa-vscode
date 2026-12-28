/** Photocards: three per member per era, earned by working with her on stage. No vscode or DOM imports here. */
import { CREWS } from "./crew.js";

export interface Card {
  /** Minutes of work with her on stage in that era. */
  minutes: number;
  /** The strip frame it shows. */
  frame: number;
  /** Left edge of the close-up in that frame. She leans a little differently in each. */
  left: number;
}

/** The part of a frame every earned card shows: her head and shoulders, in sprite pixels. */
export const CLOSE_UP = { top: 2, width: 56, height: 74 } as const;
/** How much wider the view of a card still to come is. An outline filling the card would not read as her. */
export const STEP_BACK = 1.5;

/** One card per star: how she stands, how she sings, and her signature pose. */
export const CARDS: readonly Card[] = [
  { minutes: 30, frame: 0, left: 18 },
  { minutes: 120, frame: 5, left: 15 },
  { minutes: 300, frame: 10, left: 16 },
];

/** Every card there is. */
export const CARD_COUNT: number = Object.values(CREWS).flat().length * CARDS.length;

/** Minutes of work by `<era>/<member>`. The cards follow from these, so only the minutes are saved. */
export type CardMinutes = Readonly<Record<string, number>>;

export function cardMinutes(minutes: CardMinutes, era: string, member: string): number {
  return minutes[`${era}/${member}`] ?? 0;
}

export function addCardMinutes(minutes: CardMinutes, era: string, member: string, count: number): CardMinutes {
  return { ...minutes, [`${era}/${member}`]: cardMinutes(minutes, era, member) + count };
}

/** Cards earned by that many minutes, which is also her stars. */
export function starsAt(minutes: number): number {
  return CARDS.filter((card) => minutes >= card.minutes).length;
}

/** How far along the way to the next star, from 0 to 1. Undefined once she has them all. */
export function starProgress(minutes: number): number | undefined {
  const stars = starsAt(minutes);
  if (stars === CARDS.length) {
    return undefined;
  }
  const from = stars > 0 ? CARDS[stars - 1].minutes : 0;
  return (minutes - from) / (CARDS[stars].minutes - from);
}

export function cardsEarned(minutes: CardMinutes): number {
  return Object.entries(CREWS).reduce((sum, [era, members]) => sum + members.reduce((stars, member) => stars + starsAt(cardMinutes(minutes, era, member)), 0), 0);
}
