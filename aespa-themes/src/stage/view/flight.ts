/** Moves drawings over the page by hand: a gift on its way to her, and small bursts around her. */

/** A place in the view, in pixels. */
export interface Point {
  x: number;
  y: number;
}

const RISE_MS = 750;
const HOLD_MS = 350;
const DROP_MS = 480;
const BURST_MS = 900;
/** How far above the straight line an arc bends, against the distance it covers. */
const BEND = 0.18;
const ARC_STEPS = 12;

export function middleOf(node: Element): Point {
  const { left, top, width, height } = node.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}

const placed = ({ x, y }: Point, scale: number) => ({ transform: `translate(${x}px,${y}px) translate(-50%,-50%) scale(${scale})` });

/** The steps of an arc from one place to another, growing or shrinking on the way. */
function arc(from: Point, to: Point, startScale: number, endScale: number): Keyframe[] {
  const bend = Math.hypot(to.x - from.x, to.y - from.y) * BEND;
  return Array.from({ length: ARC_STEPS + 1 }, (_, i) => {
    const t = i / ARC_STEPS;
    const straight = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
    return placed({ x: straight.x, y: straight.y - bend * 4 * t * (1 - t) }, startScale + (endScale - startScale) * t);
  });
}

/** Carry a gift up to her, then down to its place, or let it fade in her hands when it has none in view. */
export async function carry(gift: HTMLElement, from: Point, her: Point, place: Point | undefined, reached: () => void): Promise<void> {
  gift.classList.add("loose");
  document.body.append(gift);
  await gift.animate(arc(from, her, 1, 2), { duration: RISE_MS, easing: "ease-out", fill: "forwards" }).finished;
  reached();
  const down = place ? arc(her, place, 2, 1) : [placed(her, 2), { ...placed(her, 0.6), opacity: 0 }];
  await gift.animate(down, { delay: HOLD_MS, duration: DROP_MS, easing: "ease-in", fill: "forwards" }).finished;
  gift.remove();
}

/** Throw small drawings outwards from a place, evenly round it. */
export function burst(drawings: readonly HTMLElement[], from: Point, reach: number): void {
  drawings.forEach((drawing, i) => {
    const angle = (i / drawings.length) * Math.PI * 2 - Math.PI / 2;
    const to = { x: from.x + Math.cos(angle) * reach, y: from.y + Math.sin(angle) * reach };
    const near = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    drawing.classList.add("loose");
    document.body.append(drawing);
    drawing.animate([{ ...placed(near, 0.4), opacity: 0 }, { ...placed(to, 1.2), opacity: 1, offset: 0.45 }, { ...placed({ x: to.x, y: to.y - reach * 0.15 }, 0.5), opacity: 0 }], { duration: BURST_MS, easing: "ease-out" }).finished.finally(() => drawing.remove());
  });
}
