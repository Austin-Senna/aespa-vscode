/** What the stage shows for a color theme, and the page that shows it. No vscode or DOM imports here. */
import { readableOn } from "../color.js";
import { ERA_THEMES, eraForColorTheme, eraTitle } from "../extension/eras.js";
import type { AlbumPage } from "./album.js";
import { BACKDROPS, PATTERNS, type Backdrop } from "./backdrops.js";
import { CREWS, DEFAULT_CREW, FRAME_HEIGHT, FRAME_WIDTH, stageMember } from "./crew.js";
import type { GiftId } from "./gifts.js";
import type { Membership } from "./membership.js";
import type { EraMove } from "./moves.js";
import type { Activity } from "./mood.js";
import type { FanTint, Tint } from "./pixels.js";
import { PROGRESS_MARKUP, PROGRESS_STYLE } from "./progressPage.js";
import { emblemTintFor, fanTintsFor, plateFor, tintFor } from "./tint.js";

export interface Scene {
  title: string;
  year: number;
  backdrop: Backdrop;
  /** Index of the backdrop's pattern, as the shader takes it. */
  pattern: number;
  /** What the title and the picker sit on, so the backdrop's ink reads whatever the shader draws behind them. */
  plate: string;
  /** Fills the level bar: the backdrop's color that stands out most from the plate. */
  accent: string;
  /** What the gifts and the stage itself are drawn in. */
  tint: Tint;
  /** What the fans are drawn in, one for each lightstick color. */
  fans: readonly FanTint[];
  /** What her emblem is drawn in, behind her. */
  emblem: Tint;
  /** Era slug whose sprites stand on the stage. */
  crew: string;
  /** That crew, in the order the picker lists them. */
  members: readonly string[];
  /** The one on stage. */
  member: string;
}

/** Messages the stage page posts to the extension. A gift goes to whoever is on stage. */
export type StageRequest = { type: "ready" } | { type: "member"; member: string } | { type: "era"; go: EraMove } | { type: "give"; gift: GiftId };

/** Messages the extension posts to the stage page. */
export type StageMessage = { type: "scene"; scene: Scene } | { type: "activity"; activity: Activity } | { type: "album"; album: readonly AlbumPage[] } | { type: "membership"; membership: Membership };

/**
 * The scene for a `workbench.colorTheme` value, with the saved member on stage.
 * A theme that is not an era gets the default era.
 */
export function sceneFor(colorTheme: string | undefined, savedMember?: unknown): Scene {
  const era = eraForColorTheme(colorTheme) ?? ERA_THEMES.find((e) => e.slug === DEFAULT_CREW)!;
  const backdrop = BACKDROPS[era.slug];
  const crew = era.slug;
  const plate = plateFor(backdrop);
  return {
    title: eraTitle(era),
    year: era.year,
    backdrop,
    pattern: PATTERNS.indexOf(backdrop.pattern),
    plate,
    accent: readableOn(plate, [backdrop.b, backdrop.glow, backdrop.a]),
    tint: tintFor(backdrop),
    fans: fanTintsFor(backdrop),
    emblem: emblemTintFor(backdrop),
    crew,
    members: CREWS[crew],
    member: stageMember(crew, savedMember),
  };
}

export interface StagePage {
  /** The webview's `cspSource`. */
  cspSource: string;
  nonce: string;
  scriptUri: string;
  /** Folder holding `<era>/<member>.png`. */
  spritesUri: string;
  /** The one font file, media/fonts/PixelifySans.ttf. */
  fontUri: string;
}

/** The stage page. Everything it loads is local to the extension; it makes no network requests. */
export function stageHtml(page: StagePage): string {
  const csp = `default-src 'none'; img-src ${page.cspSource}; font-src ${page.cspSource}; style-src 'nonce-${page.nonce}'; script-src 'nonce-${page.nonce}'`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>aespa stage</title>
<style nonce="${page.nonce}">
@font-face{font-family:"Pixelify Sans";src:url("${page.fontUri}") format("truetype");font-weight:400}
html,body{margin:0;padding:0;height:100%;overflow:hidden;background:#0b0b10}
/* One weight throughout: the font's bold closes up its small letters, and none is faked.
   --px is one sprite pixel, so also the sprite's scale. The rim, the stage floor and the ledge are counted in it.
   She takes the width there is, or the height less twice what stands below her, since equal room above keeps her centred. */
body{--px:clamp(1px,min((100vw - 12px)/${FRAME_WIDTH},(100vh - var(--below)*2)/${FRAME_HEIGHT}),8px);--ink:#f3efe6;--plate:#0b0b10;--rim:#fff;--halo:#fff;--line:#0b0b10;--main:#444;color:var(--ink);font:12px/1 "Pixelify Sans",var(--vscode-font-family,system-ui,sans-serif);font-synthesis:none}
body[data-ready] main{visibility:visible}
#field{position:fixed;inset:0;width:100%;height:100%;display:block}
/* Equal rows above and below keep the character on the view's centre; the title sits over her head. Nothing shows until the first scene arrives. */
main{position:relative;height:100%;visibility:hidden;display:grid;grid-template:minmax(0,1fr) auto minmax(0,1fr)/minmax(0,1fr);justify-items:center}
header,#members{display:flex;box-sizing:border-box;max-width:calc(100% - 12px);background:color-mix(in srgb,var(--plate) 90%,transparent);clip-path:polygon(0 2px,2px 2px,2px 0,calc(100% - 2px) 0,calc(100% - 2px) 2px,100% 2px,100% calc(100% - 2px),calc(100% - 2px) calc(100% - 2px),calc(100% - 2px) 100%,2px 100%,2px calc(100% - 2px),0 calc(100% - 2px))}
/* The title is the era switch: an arrow either side steps through the eras, the name opens the list. */
header{position:relative;z-index:1;align-self:end;align-items:stretch;min-width:0;margin-bottom:calc(4px + var(--px)*2)}
header button{all:unset;box-sizing:border-box;cursor:pointer}
header button:hover{background:color-mix(in srgb,var(--ink) 16%,transparent)}
header button:focus-visible{outline:2px solid currentColor;outline-offset:-4px}
header button[data-era=previous],header button[data-era=next]{flex:none;display:grid;place-items:center;width:24px;font-size:22px}
#era{display:flex;align-items:baseline;min-width:0;gap:8px;padding:6px 5px}
#title{display:flex;margin:0;min-width:0;font-size:clamp(16px,7.6vw,33px);font-weight:400;text-transform:uppercase;white-space:nowrap}
#name{min-width:0;overflow:hidden;text-overflow:ellipsis}
#year{font-size:12px}
#spot{position:relative;width:calc(var(--px)*${FRAME_WIDTH});height:calc(var(--px)*${FRAME_HEIGHT})}
#spot::before{content:"";position:absolute;inset:-12%;background:radial-gradient(closest-side,color-mix(in srgb,var(--halo) 60%,transparent),transparent);pointer-events:none}
#crew{all:unset;position:absolute;inset:0;cursor:pointer}
#crew:focus-visible{outline:2px solid var(--ink);outline-offset:-2px}
#crew canvas{display:block;width:100%;height:100%;image-rendering:pixelated;filter:drop-shadow(var(--px) 0 var(--rim)) drop-shadow(calc(var(--px)*-1) 0 var(--rim)) drop-shadow(0 calc(var(--px)*-1) var(--rim)) drop-shadow(0 var(--px) calc(var(--px)*2) #0008)}
/* The crew are drawn from the waist up, so the front of the stage is the ledge they stand behind: flush with the cut and lit along the top. */
#floor{display:flex;flex-direction:column;align-items:center;box-sizing:border-box;width:100%;min-height:0}
#members{position:relative;flex:none;flex-wrap:wrap;min-width:clamp(min(280px,100% - 12px),calc(var(--px)*${FRAME_WIDTH}),420px)}
#members button{all:unset;box-sizing:border-box;flex:1 0 auto;cursor:pointer;padding:9px clamp(2px,4vw - 4px,10px);text-align:center;text-transform:capitalize;white-space:nowrap}
#members button:hover{background:color-mix(in srgb,var(--ink) 16%,transparent)}
#members button:focus-visible{outline:2px solid currentColor;outline-offset:-4px}
#members button[aria-pressed=true]{background:var(--ink);color:var(--plate)}
${PROGRESS_STYLE}</style>
</head>
<body data-sprites="${page.spritesUri}">
<canvas id="field"></canvas>
${PROGRESS_MARKUP.lights}
<main><header><button type="button" data-era="previous" aria-label="Previous era">&#8249;</button><h1 id="title"><button type="button" id="era" data-era="choose" title="Choose era"><span id="name"></span><span id="year"></span></button></h1><button type="button" data-era="next" aria-label="Next era">&#8250;</button></header><div id="spot">${PROGRESS_MARKUP.behind}<button type="button" id="crew" aria-label="Cheer"></button></div><div id="floor"><div id="front"><nav id="members" aria-label="Member on stage"></nav>${PROGRESS_MARKUP.front}</div>${PROGRESS_MARKUP.pit}</div></main>
${PROGRESS_MARKUP.overlays}
<script nonce="${page.nonce}" src="${page.scriptUri}"></script>
</body>
</html>
`;
}
