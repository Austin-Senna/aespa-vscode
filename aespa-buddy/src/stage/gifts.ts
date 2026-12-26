/** The gift catalogue. A gift is a row here and a drawing in pixels.ts; the rules in membership.ts and the page read both. No vscode or DOM imports here. */

export interface Gift {
  name: string;
  /** What the tray says about it. */
  line: string;
  /** Streams it takes. */
  price: number;
  /** Level that opens it. */
  level: number;
  /** A keepsake is given to a member once and stays on her shelf; anything else can be sent again and again. */
  keepsake: boolean;
}

/** In the order the tray and the shelf list them. The same for every member. */
export const GIFTS = {
  letter: { name: "Fan letter", line: "A few kind words. She reads every one.", price: 20, level: 1, keepsake: false },
  bouquet: { name: "Bouquet", line: "Fresh flowers for the dressing room.", price: 60, level: 2, keepsake: true },
  cup: { name: "Cafe cup", line: "From the cafe event MYs put on for her.", price: 80, level: 3, keepsake: true },
  cake: { name: "Cafe cake", line: "One slice for her, the rest for the staff.", price: 100, level: 3, keepsake: true },
  slogan: { name: "Slogan towel", line: "Her emblem, big enough to spot from the stage.", price: 120, level: 4, keepsake: true },
  plush: { name: "Mamba plush", line: "The villain, but soft. Naps when she naps.", price: 150, level: 5, keepsake: true },
  wreath: { name: "Rice wreath", line: "Flowers for the lobby, rice for charity.", price: 200, level: 6, keepsake: true },
} as const satisfies Record<string, Gift>;

export type GiftId = keyof typeof GIFTS;

export const GIFT_IDS = Object.keys(GIFTS) as GiftId[];

export function isGiftId(value: unknown): value is GiftId {
  return typeof value === "string" && Object.hasOwn(GIFTS, value);
}
