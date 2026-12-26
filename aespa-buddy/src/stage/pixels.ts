/** Pixel drawings for the crowd and the gifts, and the era tints they are drawn in. No vscode or DOM imports here. */
import { isCandleLit } from "./dates.js";
import type { GiftId } from "./gifts.js";

/** The colors a gift's letters stand for; `.` is clear. */
export interface Tint {
  /** Outline. The darkest, so a drawing reads on a pale field. */
  o: string;
  /** The era's main color. */
  m: string;
  /** Between the main color and the paper. */
  d: string;
  /** The era's highlight. */
  g: string;
  /** The lightest. */
  p: string;
}

/** Rows of a drawing, one letter per pixel. */
export type Pixels = readonly string[];

/** The colors a fan's letters stand for, besides `.` for clear. */
export interface FanTint {
  /** The fan, a silhouette against the stage, and the outline of the lightstick. */
  s: string;
  /** Stage light on their hair and shoulders, and a lightstick turned down. */
  e: string;
  /** Handle. */
  h: string;
  /** The lightstick's color. */
  c: string;
  /** Where the tube is brightest. */
  r: string;
  /** The glow around it. */
  a: string;
}

/** A lightstick: a glowing tube curled into a swirl, open at the top right, on a slim handle. Lit, flaring, or turned down. */
const LIGHTSTICK = {
  rest: [
    "..............",
    "....ssss......",
    "...srrrrs.s...",
    "..srccccssrs..",
    ".srcssrcrsrrs.",
    ".srcsssrcsrcs.",
    ".srcssrcssrcs.",
    ".srcssssssrcs.",
    ".srcrssssrccs.",
    "..srcrrrrccs..",
    "...srcccccs...",
    "....sshhss....",
    ".....shhs.....",
    ".....shhs.....",
    ".....shhs.....",
    ".....shhs.....",
    ".....shhs.....",
    "......ss......",
  ],
  bright: [
    "....aaaa......",
    "...assssa.a...",
    "..asrrrrsasa..",
    ".asrrrrrssrsa.",
    "asrrssrrrsrrsa",
    "asrrsssrrsrrsa",
    "asrrssrrssrrsa",
    "asrrssssssrrsa",
    "asrrrssssrrrsa",
    ".asrrrrrrrrsa.",
    "..asrrrrrrsa..",
    "...asshhssa...",
    ".....shhs.....",
    ".....shhs.....",
    ".....shhs.....",
    ".....shhs.....",
    ".....shhs.....",
    "......ss......",
  ],
  dim: [
    "..............",
    "....ssss......",
    "...seeees.s...",
    "..seeeeesses..",
    ".seesseeesees.",
    ".seessseesees.",
    ".seesseessees.",
    ".seessssssees.",
    ".seeesssseees.",
    "..seeeeeeees..",
    "...seeeeees...",
    "....sshhss....",
    ".....shhs.....",
    ".....shhs.....",
    ".....shhs.....",
    ".....shhs.....",
    ".....shhs.....",
    "......ss......",
  ],
} as const satisfies Record<string, Pixels>;

export type Light = keyof typeof LIGHTSTICK;

/** Fans from behind with their right arm up. */
const FANS: readonly Pixels[] = [
  [
    "............ee.",
    "....eeee....ss.",
    "...esssse...ss.",
    "..esssssse.ess.",
    "..ssssssss.sss.",
    "..ssssssss.ss..",
    "...ssssss.sss..",
    "....ssss..sss..",
    "..eessssesss...",
    ".essssssssss...",
    "ssssssssssss...",
    "ssssssssssss...",
    "ssssssssssss...",
  ],
  [
    "............ee.",
    "....eeee....ss.",
    "...esssse...ss.",
    ".e.ssssss.eess.",
    "esssssssssssss.",
    "ss.ssssss.sss..",
    "ss.ssssss.sss..",
    "ss..ssss..sss..",
    ".s..ssss.sss...",
    "..eessssesss...",
    ".essssssssss...",
    "ssssssssssss...",
    "ssssssssssss...",
  ],
  [
    "............ee.",
    "....eeee....ss.",
    "..eessssee..ss.",
    ".esssssssseess.",
    ".sssssssssssss.",
    ".ssssssssssss..",
    ".ssssssssssss..",
    ".ss.ssss.ssss..",
    "....ssss.sss...",
    "..eessssesss...",
    ".essssssssss...",
    "ssssssssssss...",
    "ssssssssssss...",
  ],
];

/** Where a lightstick starts from the fan holding it: this far right, and this far up, so the fist closes on the handle. */
const GRIP = { right: 6, up: 14 } as const;

const mirrored = (row: string) => [...row].reverse().join("");

/** A fan holding a lightstick up in their right hand, or in their left. The swirl curls the same way in both. */
function holding(fan: Pixels, stick: Pixels, left: boolean): Pixels {
  const width = GRIP.right + stick[0].length;
  const body = [...Array<string>(GRIP.up).fill(""), ...fan].map((row) => (left ? mirrored(row).padStart(width, ".") : row.padEnd(width, ".")));
  const from = left ? 0 : GRIP.right;
  return body.map((row, y) => [...row].map((letter, x) => (letter === "." ? (stick[y]?.[x - from] ?? ".") : letter)).join(""));
}

/** Every fan with that light in one hand, then in the other. */
const holders = (light: Light): readonly Pixels[] => Array.from({ length: FANS.length * 2 }, (_, look) => holding(FANS[look % FANS.length], LIGHTSTICK[light], look % 2 === 1));

/** Every look a fan can have, by how their lightstick is lit. */
export const FAN_LOOKS: Readonly<Record<Light, readonly Pixels[]>> = { rest: holders("rest"), bright: holders("bright"), dim: holders("dim") };

export const FAN_WIDTH: number = FAN_LOOKS.rest[0][0].length;
export const FAN_HEIGHT: number = FAN_LOOKS.rest[0].length;

/** What floats up while she sings. */
export const NOTE: Pixels = ["...gggg", "...gggg", "...g..g", "...g..g", ".ggg.gg", "ggg.ggg", ".g...g."];

/** What bursts around her when she is given something. */
export const SPARKLE: Pixels = ["..g..", "..p..", "gpppg", "..p..", "..g.."];

const LETTER: Pixels = [
  "................",
  "................",
  "................",
  "................",
  ".oooooooooooooo.",
  ".ooppppppppppoo.",
  ".opoppppppppopo.",
  ".oppoppppppoppo.",
  ".opppmmppmmpppo.",
  ".opppmmmmmmpppo.",
  ".oppppmmmmppppo.",
  ".opppdpmmpdpppo.",
  ".oppdppppppdppo.",
  ".opdppppppppdpo.",
  ".oddddddddddddo.",
  ".oooooooooooooo.",
];

const LETTER_BUNDLE: Pixels = [
  "................",
  "................",
  "...ooooooooooooo",
  "...opppppppppppo",
  ".ooooooooooooopo",
  ".opppppppppppopo",
  "oooooooooooooopo",
  "oopppppppppooopo",
  "opopppppppopoopo",
  "oppopmpmpoppoopo",
  "opppmmmmmpppoopo",
  "opppmmmmmpppoooo",
  "oppdpmmmpdppoo..",
  "opdpppmpppdpoo..",
  "odddddddddddo...",
  "ooooooooooooo...",
];

const LETTER_BOX: Pixels = [
  "................",
  "....oooooooo....",
  "....oppppppo....",
  ".ooooddppddoooo.",
  ".oppoppddppoppo.",
  ".oddopmmmmpoddo.",
  ".oppoppmmppoppo.",
  "oooooooooooooooo",
  "oddddddddddddddo",
  "oooooooooooooooo",
  ".ommmppmmppmmmo.",
  ".ommmppppppmmmo.",
  ".ommmmppppmmmmo.",
  ".ommmmmppmmmmmo.",
  ".ommmmmmmmmmmmo.",
  ".oooooooooooooo.",
];

const LETTER_BOX_FULL: Pixels = [
  "....oooooooo....",
  ".ooooppppppoooo.",
  ".oppoddppddoppo.",
  "oooooppddppooooo",
  "oppppooooooppppo",
  "oddddoppppoddddo",
  "oppppodmmdoppppo",
  "oooooooooooooooo",
  "oddddddddddddddo",
  "oooooooooooooooo",
  ".ommmmmmmmmmmmo.",
  ".ompmpmmoooooooo",
  ".ompppmmoddppddo",
  ".ommpmmmoppddppo",
  ".ommmmmmoppmmppo",
  ".ooooooooooooooo",
];

/** Her pile of letters, by how many it takes to get there. */
const LETTER_PILE = [
  { letters: 50, pixels: LETTER_BOX_FULL },
  { letters: 20, pixels: LETTER_BOX },
  { letters: 5, pixels: LETTER_BUNDLE },
] as const;

const CAKE: Pixels = [
  "................",
  "................",
  ".......oo.......",
  "......ommo......",
  "......oppo......",
  "..ooooommooooo..",
  ".oppppppppppppo.",
  ".oppppppppppppo.",
  ".opmpppmmpppmpo.",
  ".ommmpmmmmpmmmo.",
  ".ommmmmmmmmmmmo.",
  ".oppppppppppppo.",
  ".ommmmmmmmmmmmo.",
  "oooooooooooooooo",
  "oddddddddddddddo",
  ".oooooooooooooo.",
];

const CAKE_LIT: Pixels = [
  ".......oo.......",
  "...d..oggo..d...",
  "......oggo......",
  "......ommo......",
  "......oppo......",
  "..ooooommooooo..",
  ".oppppppppppppo.",
  ".oppppppppppppo.",
  ".opmpppmmpppmpo.",
  ".ommmpmmmmpmmmo.",
  ".ommmmmmmmmmmmo.",
  ".oppppppppppppo.",
  ".ommmmmmmmmmmmo.",
  "oooooooooooooooo",
  "oddddddddddddddo",
  ".oooooooooooooo.",
];

const PLUSH: Pixels = [
  ".....ooooo......",
  "...oommmmmoo....",
  "..ommmmmmmmmo...",
  "..ompommmmmmo...",
  "..omoommmmmmo...",
  "m.ommmddmmmmo...",
  ".mmooommmmmmo...",
  "m..oppppmmmo....",
  "....oopppmmo.oo.",
  "..oooopppmmoomo.",
  ".ommmmppmmmmommo",
  "ommdmmmmmmdmmmmo",
  "oommmmmmmmmmmoo.",
  "ommoooooooooommo",
  "ommmdmmmdmmmdmmo",
  ".oooooooooooooo.",
];

const PLUSH_ASLEEP: Pixels = [
  ".....ooooo......",
  "...oommmmmoo....",
  "..ommmmmmmmmo...",
  "..ommmmmmmmmo...",
  "..omoommmmmmo...",
  "m.ommmddmmmmo...",
  ".mmooommmmmmo...",
  "m..oppppmmmo....",
  "....oopppmmo.oo.",
  "..oooopppmmoomo.",
  ".ommmmppmmmmommo",
  "ommdmmmmmmdmmmmo",
  "oommmmmmmmmmmoo.",
  "ommoooooooooommo",
  "ommmdmmmdmmmdmmo",
  ".oooooooooooooo.",
];

/** The towel over a rail, with each member's emblem. */
const TOWELS: Readonly<Record<string, Pixels>> = {
  karina: [
    "oooooooooooooooo",
    "oddddddddddddddo",
    "oommmmmmmmmmmmoo",
    ".ommppmmmppmmmo.",
    ".omppppmppppmmo.",
    ".ompppppppppmmo.",
    ".ompppppppppmmo.",
    ".ommpppppppmmmo.",
    ".ommmpppppmmmmo.",
    ".ommmmpppmmmmmo.",
    ".ommmmmpmmmmmmo.",
    ".ommmmmmmmmmmmo.",
    ".oppppppppppppo.",
    ".opoppoppoppopo.",
    ".opoppoppoppopo.",
    ".oooooooooooooo.",
  ],
  giselle: [
    "oooooooooooooooo",
    "oddddddddddddddo",
    "oommmmmmmmmmmmoo",
    ".ommmmpppmmmmmo.",
    ".ommpppmmmmmmmo.",
    ".ommppmmmmmmmmo.",
    ".ompppmmmmmmmmo.",
    ".ompppmmmmmmmmo.",
    ".omppppmmmmpmmo.",
    ".ommppppppppmmo.",
    ".ommpppppppmmmo.",
    ".ommmmpppmmmmmo.",
    ".oppppppppppppo.",
    ".opoppoppoppopo.",
    ".opoppoppoppopo.",
    ".oooooooooooooo.",
  ],
  winter: [
    "oooooooooooooooo",
    "oddddddddddddddo",
    "oommmmmmmmmmmmoo",
    ".ommmmmpmmmmmmo.",
    ".ommmmmpmmmmmmo.",
    ".ommmmpppmmmmmo.",
    ".ompppppppppmmo.",
    ".ommpppppppmmmo.",
    ".ommmpppppmmmmo.",
    ".ommmpppppmmmmo.",
    ".ommpppmpppmmmo.",
    ".ommpmmmmmpmmmo.",
    ".oppppppppppppo.",
    ".opoppoppoppopo.",
    ".opoppoppoppopo.",
    ".oooooooooooooo.",
  ],
  ningning: [
    "oooooooooooooooo",
    "oddddddddddddddo",
    "oommmmmmmmmmmmoo",
    ".ompppmmmpppmmo.",
    ".omppppmppppmmo.",
    ".ompppppppppmmo.",
    ".ommpppppppmmmo.",
    ".ommmmpppmmmmmo.",
    ".ommpppppppmmmo.",
    ".ommpppmpppmmmo.",
    ".ommmpmmmpmmmmo.",
    ".ommmmmmmmmmmmo.",
    ".oppppppppppppo.",
    ".opoppoppoppopo.",
    ".opoppoppoppopo.",
    ".oooooooooooooo.",
  ],
};

const GIFT_PIXELS: Readonly<Record<Exclude<GiftId, "slogan">, Pixels>> = {
  letter: LETTER,
  bouquet: [
    "....ooo..ooo....",
    "...ommmoodddo...",
    "..oompmoodmdoo..",
    ".oooommmdddoooo.",
    ".odddoommoommmo.",
    ".odmdommmmompmo.",
    ".odddomppmommmo.",
    ".oopoommmmoopoo.",
    ".opppdoooodpppo.",
    "..opppdppdpppo..",
    "...oppdppdppo...",
    "....oppddppo....",
    "....ommmmmmo....",
    ".....oppppo.....",
    ".....oddddo.....",
    "......oooo......",
  ],
  cup: [
    "................",
    "....oooooooo....",
    "...oppppppppo...",
    "..oooooooooooo..",
    "..oddddddddddo..",
    "..oooooooooooo..",
    "...oppppppppo...",
    "...ommmmmmmmo...",
    "...omppmmppmo...",
    "...omppppppmo...",
    "...ommppppmmo...",
    "...ommmppmmmo...",
    "...ommmmmmmmo...",
    "....oppppppo....",
    "....oddddddo....",
    "....oooooooo....",
  ],
  cake: CAKE,
  plush: PLUSH,
  wreath: [
    ".....oooooo.....",
    "...oompmmmpoo...",
    "..ommmmmmmmmmo..",
    "..opmmoooommpo..",
    ".ommmo....ommmo.",
    ".ommpo....opmmo.",
    ".ompmo....ommpo.",
    ".ommmo....ommmo.",
    "..oooommmmoooo..",
    "..oppoommooppo..",
    "..opppoddopppo..",
    "..oooooooooooo..",
    "...oppmppmppo...",
    "...oppmmmmppo...",
    "...opppmmpppo...",
    "...oooooooooo...",
  ],
};

/** A gift as the tray shows it. The towel is the only one that differs by member. */
export function giftPixels(id: GiftId, member: string): Pixels {
  return id === "slogan" ? TOWELS[member] : GIFT_PIXELS[id];
}

/** What a shelf's drawings depend on besides what is on it. */
export interface ShelfMoment {
  /** Fan letters she has been sent. */
  letters: number;
  /** Whether the plush has its eyes closed. */
  napping: boolean;
  /** For the date, by the local calendar. */
  now: number;
}

/** A gift as her shelf shows it now. Letters pile up, the plush shuts its eyes, and the cake has its days. */
export function shelfPixels(id: GiftId, member: string, { letters, napping, now }: ShelfMoment): Pixels {
  switch (id) {
    case "letter":
      return LETTER_PILE.find((pile) => letters >= pile.letters)?.pixels ?? LETTER;
    case "cake":
      return isCandleLit(member, now) ? CAKE_LIT : CAKE;
    case "plush":
      return napping ? PLUSH_ASLEEP : PLUSH;
    default:
      return giftPixels(id, member);
  }
}

const BLINK_EVERY_MS = 6000;
const BLINK_MS = 200;

/** Whether the plush is in the middle of a blink. */
export function isBlinking(now: number): boolean {
  return now % BLINK_EVERY_MS < BLINK_MS;
}
