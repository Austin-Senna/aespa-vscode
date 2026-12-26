/** The days a member's cake has its candle lit, by the local calendar. Nothing announces them. No vscode or DOM imports here. */

/** Month and day, from 1. */
type Day = readonly [month: number, day: number];

const DEBUT: Day = [11, 17];

const BIRTHDAYS: Readonly<Record<string, Day>> = {
  karina: [4, 11],
  giselle: [10, 30],
  winter: [1, 1],
  ningning: [10, 23],
};

export function isCandleLit(member: string, now: number): boolean {
  const date = new Date(now);
  return [DEBUT, BIRTHDAYS[member]].some((day) => day?.[0] === date.getMonth() + 1 && day[1] === date.getDate());
}
