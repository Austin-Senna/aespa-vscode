/**
 * The page's styles and markup for the stage around her, the level bar, her shelf, the crowd, the gift tray and the photocard binder.
 * What fits under the character is decided here, by height alone: a short view loses the shelf first, then the crowd, then the bar.
 * Each step says how much room to keep below her, and she scales into the rest.
 */

const BAR_FITS = "(min-height:250px)";
const CROWD_FITS = "(min-height:360px)";
const SHELF_FITS = "(min-height:480px)";
/** Narrower than this, the picker takes two rows. */
const PICKER_WRAPS = "(max-width:203px)";

export const PROGRESS_STYLE = `
#bar,#cards,.tile,dialog header button{all:unset;box-sizing:border-box;cursor:pointer}
[hidden]{display:none!important}
#my,#shelf,#pit,#lights,#encore{display:none}
body{--picker:0px;--below:calc(44px + var(--picker))}
@media ${PICKER_WRAPS}{body{--picker:28px}}
@media ${BAR_FITS}{body{--below:calc(68px + var(--picker))}#my,#encore{display:flex}}
@media ${CROWD_FITS}{body{--below:calc(114px + var(--picker));--sign:14px}#pit,#lights{display:block}}
@media ${SHELF_FITS}{body{--below:calc(104px + max(48px,10vh) + var(--picker))}#shelf{display:flex}}
/* The front of the stage: footlights along the lip, then her name, the bar and her shelf on its face. */
#front{position:relative;flex:none;display:flex;flex-direction:column;align-items:center;width:100%;padding:6px 0;background:linear-gradient(color-mix(in srgb,var(--line) 62%,var(--main)),color-mix(in srgb,var(--line) 88%,var(--main)));border-bottom:2px solid var(--line)}
#front::before{content:"";position:absolute;inset:0 0 auto;height:max(3px,var(--px));background:repeating-linear-gradient(90deg,var(--rim) 0 calc(var(--px)*4),color-mix(in srgb,var(--rim) 45%,var(--line)) 0 calc(var(--px)*6));box-shadow:0 0 calc(var(--px)*4) var(--rim)}
#members{margin-top:max(0px,var(--px) - 3px)}
/* The boards she stands on, running back into the dark behind her. */
#spot::after{content:"";position:absolute;z-index:-1;left:50%;bottom:0;width:100vw;height:calc(var(--px)*16);margin-left:-50vw;background:linear-gradient(transparent,color-mix(in srgb,var(--rim) 40%,transparent)),repeating-linear-gradient(transparent 0 calc(var(--px)*3),color-mix(in srgb,var(--line) 40%,transparent) 0 calc(var(--px)*4)),color-mix(in srgb,var(--line) 70%,var(--main));clip-path:polygon(8% 0,92% 0,100% 100%,0 100%)}
#spot{z-index:0}
/* The rig: a truss across the top with three lamps, each with a beam that drifts. */
#lights{position:fixed;inset:0 0 50%;overflow:hidden;pointer-events:none}
#lights::before{content:"";position:absolute;inset:0 0 auto;z-index:1;height:8px;box-sizing:border-box;border:solid var(--line);border-width:2px 0;background:repeating-linear-gradient(45deg,var(--line) 0 2px,transparent 0 6px),color-mix(in srgb,var(--line) 60%,var(--main))}
.lamp{position:absolute;top:8px;width:14px;height:10px;margin-left:-7px;background:var(--line);clip-path:polygon(28% 0,72% 0,72% 30%,100% 30%,100% 100%,0 100%,0 30%,28% 30%)}
.beam{position:absolute;top:17px;width:110px;height:calc(100% + 60px);margin-left:-55px;background:linear-gradient(color-mix(in srgb,var(--rim) 62%,transparent),transparent 92%);clip-path:polygon(46% 0,54% 0,100% 100%,0 100%);transform-origin:50% 0;animation:drift calc(11s*var(--pace,1)) ease-in-out infinite alternate}
/* An encore hurries the beams. */
body[data-encore]:not([data-mood=sleep]){--pace:.22}
.beam:nth-of-type(1),.lamp:nth-of-type(1){left:16%;--aim:-24deg}
.beam:nth-of-type(2),.lamp:nth-of-type(2){left:50%;--aim:0deg;animation-duration:calc(14s*var(--pace,1))}
.beam:nth-of-type(3),.lamp:nth-of-type(3){left:84%;--aim:24deg;animation-duration:calc(9s*var(--pace,1))}
.beam{transform:rotate(var(--aim))}
body[data-mood=sleep] .beam{opacity:.35}
.beam{transition:opacity 1s}
@keyframes drift{0%{transform:rotate(calc(var(--aim) - 7deg))}to{transform:rotate(calc(var(--aim) + 7deg))}}
/* The encore's sign, hung from the rig. The shortest view has no room for it over the title. */
#encore{position:fixed;top:var(--sign,0px);margin:0;left:50%;z-index:1;align-items:center;gap:6px;padding:2px 7px;border:1px solid var(--accent);background:var(--plate);white-space:nowrap;pointer-events:none;transform:translateX(-50%);animation:glow 1.4s ease-in-out infinite alternate}
#encore b{font:inherit}
@keyframes glow{to{box-shadow:0 0 12px 1px var(--accent)}}
/* Her emblem behind her, as high as there is room for, and a few small ones on the air. Notes join them while she sings. */
#emblem{position:absolute;left:50%;top:max(calc(var(--px)*-86),calc((100vh - var(--px)*96)/-2 + 26px));width:calc(var(--px)*70);height:auto;transform:translateX(-50%);opacity:.6}
#air .pixels{position:absolute;bottom:18%;width:calc(var(--px)*var(--size,9));height:auto;opacity:0;animation:float 13s linear infinite}
#air .pixels:nth-child(1){left:2%}
#air .pixels:nth-child(2){left:90%;animation-delay:-4s}
#air .pixels:nth-child(3){left:14%;--size:6;animation-delay:-7.5s}
#air .pixels:nth-child(4){left:80%;--size:6;animation-delay:-10s}
#air .note{display:none;animation-duration:3.6s}
body[data-mood=sing] #air .note{display:block}
body[data-mood=sleep] #air .pixels{animation-play-state:paused}
@keyframes float{0%{opacity:0;transform:none}15%,60%{opacity:.75}50%{transform:translate(calc(var(--px)*4),calc(var(--px)*-45))}to{opacity:0;transform:translateY(calc(var(--px)*-90))}}
#pit{position:relative;flex:1 1 0;min-height:0;width:100%;background:linear-gradient(color-mix(in srgb,var(--line) 78%,var(--main)),color-mix(in srgb,var(--line) 38%,var(--main)))}
#crowd{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#fans{position:absolute;right:4px;bottom:4px;padding:3px 5px;background:color-mix(in srgb,var(--plate) 85%,transparent)}
#my{position:relative;flex:none;width:min(calc(var(--px)*96),420px);min-width:min(280px,100% - 12px);height:22px;background:color-mix(in srgb,var(--plate) 90%,transparent);border-top:1px solid color-mix(in srgb,var(--ink) 20%,transparent);font-variant-numeric:tabular-nums;white-space:nowrap}
#bar{position:relative;flex:1;display:flex;align-items:center;gap:8px;min-width:0;padding:0 8px}
#cards{position:relative;flex:none;display:flex;align-items:center;gap:3px;padding:0 8px;border-left:1px solid color-mix(in srgb,var(--ink) 20%,transparent)}
#cards[data-new]::after{content:"";position:absolute;top:3px;right:3px;width:5px;height:5px;border-radius:50%;background:var(--accent)}
#bar:hover,#cards:hover{background:color-mix(in srgb,var(--ink) 10%,transparent)}
#bar:focus-visible,#cards:focus-visible,.tile:focus-visible,#pages:focus-visible,dialog header button:focus-visible{outline:2px solid currentColor;outline-offset:-3px}
#track{flex:1;height:6px;overflow:hidden;background:color-mix(in srgb,var(--ink) 20%,transparent)}
#fill{display:block;height:100%;background:var(--accent);transform-origin:left;transform:scaleX(var(--progress,0));transition:transform 1s ease-out}
#since{position:absolute;inset:0;display:grid;place-items:center;background:var(--plate);pointer-events:none;animation:linger 3s both}
.gain{position:absolute;right:4px;top:-12px;padding:2px 4px;background:var(--plate);animation:rise 1.6s ease-out both;pointer-events:none}
/* Every gift has its place, and an empty one shows the outline of what goes there. */
#shelf{position:relative;flex:none;align-items:flex-end;justify-content:center;gap:clamp(0px,1vw,8px);margin:6px 0 0;padding:0;list-style:none}
/* The tray would cut the shelf in half. */
#shelf[data-cut]{visibility:hidden}
#shelf li{position:relative}
.pixels{display:block;image-rendering:pixelated}
#shelf .pixels{width:32px;height:32px}
#shelf .empty{opacity:.22}
#shelf b{position:absolute;right:-2px;bottom:-2px;padding:2px 3px;background:var(--plate);font-size:12px}
/* Seven gifts at full size need this much. */
@media (max-width:239px){#shelf .pixels{width:24px;height:24px}}
#shelf .landed .pixels{animation:land .5s ease-out,shine 1.1s ease-out}
@keyframes land{0%{transform:none}25%{transform:scale(1.15,.8);transform-origin:50% 100%}55%{transform:translateY(-6px)}80%{transform:scale(1.06,.94);transform-origin:50% 100%}to{transform:none}}
@keyframes shine{0%,30%{filter:brightness(1.9) drop-shadow(0 0 6px var(--rim))}to{filter:none}}
/* Placed by its middle, then moved by the page. */
.loose{position:fixed;left:0;top:0;z-index:3;width:calc(var(--px)*9);height:auto;pointer-events:none}
.loose.gift{width:32px}
/* A new card turns over near the bar, waits to be read, then goes to the Cards button. */
.earned{position:fixed;left:50%;bottom:max(6px,calc(50vh - var(--px)*48 - 130px));z-index:3;width:var(--card);margin-left:calc(var(--card)/-2);perspective:600px;pointer-events:none;animation:collect 3.2s ease-in both}
.turn{display:grid;transform-style:preserve-3d;animation:turn .8s ease-out both}
.turn>*{grid-area:1/1;backface-visibility:hidden}
.back{display:grid;place-items:center;box-sizing:border-box;border-radius:6px;border:4px solid var(--plate);background:var(--accent);color:var(--plate);font-size:34px;transform:rotateY(180deg)}
@keyframes linger{0%,75%{opacity:1}to{opacity:0}}
@keyframes rise{0%{opacity:0}25%,60%{opacity:1}to{opacity:0;transform:translateY(-16px)}}
@keyframes collect{0%{opacity:0;transform:translateY(40px) scale(.7)}18%{opacity:1;transform:none}80%{opacity:1;transform:none}to{opacity:0;transform:translate(var(--to-x,0),var(--to-y,0)) scale(.1)}}
@keyframes turn{0%,20%{transform:rotateY(180deg)}to{transform:none}}
@keyframes sheen{0%,15%{transform:translateX(-75%)}70%,to{transform:translateX(75%)}}
@keyframes fade{0%,to{opacity:0}15%,85%{opacity:1}}
body{--card:min(92px,(100vw - 40px)/4)}
dialog{box-sizing:border-box;margin:0;padding:0;border:0;color:var(--ink);background:var(--plate);font:inherit}
dialog header{display:flex;align-self:stretch;align-items:center;gap:8px;max-width:none;margin:0;padding:0 2px 0 8px;height:22px;clip-path:none;background:none;white-space:nowrap}
dialog h2{flex:1;margin:0;min-width:0;overflow:hidden;text-overflow:ellipsis;font:inherit}
dialog header button{padding:5px 6px}
dialog header button:hover,.tile:not([aria-disabled=true]):hover{background:color-mix(in srgb,var(--ink) 16%,transparent)}
.close{font-size:22px}
/* The tray stops at her feet: half the view, less half of her. */
#tray{position:fixed;inset:auto 0 0;z-index:2;width:100%;max-width:none;height:calc(50vh - var(--px)*48);max-height:none;overflow:auto;border-top:1px solid color-mix(in srgb,var(--ink) 30%,transparent)}
#tray header{max-width:400px;margin:0 auto}
#recipient{text-transform:capitalize}
#gifts{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));max-width:400px;margin:0 auto}
.tile{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;height:32px;font-size:12px;text-align:center;white-space:nowrap}
.tile .pixels{width:16px;height:16px}
.tile[aria-disabled=true]{cursor:default}
.tile[aria-disabled=true] .pixels{opacity:.45}
#line{display:none;box-sizing:border-box;max-width:400px;min-height:36px;margin:0 auto;padding:4px 8px;line-height:14px;color:color-mix(in srgb,var(--ink) 72%,var(--plate))}
#line b{margin-right:4px;font:inherit;color:var(--ink)}
@media ${CROWD_FITS}{
.tile{gap:6px;height:60px}
.tile .pixels{width:32px;height:32px}
}
@media ${SHELF_FITS}{
#tray{height:auto;padding:4px 0}
#line{display:block}
}
#binder{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;overflow:hidden}
#binder[open]{display:flex;flex-direction:column}
#binder header{flex:none;height:28px}
#pages{flex:1;overflow:hidden auto;padding-bottom:12px}
/* Off-screen eras are not drawn, so their sheens do not run either. */
#pages section{display:grid;grid-template-columns:repeat(4,minmax(0,96px));justify-content:center;gap:4px;padding:0 6px;content-visibility:auto;contain-intrinsic-size:auto 170px}
#pages h3{grid-column:1/-1;margin:14px 0 4px}
.cell{min-width:0;padding:2px;text-align:center}
.stars{display:flex;justify-content:center;gap:2px;padding:6px 0 4px}
.stars .pixels{width:9px;height:9px}
.stars .unlit{opacity:.25}
.next{display:block;height:4px;background:color-mix(in srgb,var(--ink) 20%,transparent)}
.next i{display:block;height:100%;background:var(--accent);transform-origin:left;transform:scaleX(var(--progress))}
/* A photocard. The border is its padding, so a border can be a gradient. */
.card{--edge:1px;position:relative;display:block;box-sizing:border-box;width:100%;aspect-ratio:55/85;padding:var(--edge);border-radius:6px;background:var(--card-ink);color:var(--card-ink);box-shadow:0 1px 3px #0006;text-align:center;white-space:nowrap}
.face{position:relative;display:block;box-sizing:border-box;height:100%;overflow:hidden;border-radius:calc(6px - var(--edge)/2);background:linear-gradient(160deg,var(--a) 25%,var(--b))}
.portrait{position:absolute;inset:0 0 auto;width:100%;height:auto;image-rendering:pixelated}
.motif{position:absolute;left:50%;top:0;width:96px;height:128px;margin-left:-48px;opacity:.2}
/* Over the sheen, so the printing always reads. */
.print{position:absolute;inset:auto 0 0;z-index:1;display:flex;align-items:center;justify-content:center;gap:3px;box-sizing:border-box;height:18px;background:var(--card-plate);font-size:12px;text-transform:capitalize}
.print .pixels{width:9px;height:9px}
.card[data-stars="2"]{--edge:3px;background:linear-gradient(135deg,var(--foil))}
.card[data-stars="3"]{--edge:3px;background:linear-gradient(135deg,var(--prism));box-shadow:0 0 7px var(--glint)}
.card[data-stars="3"] .motif{opacity:.35}
.card[data-stars="3"] .face::before{content:"";position:absolute;inset:0;background:linear-gradient(115deg,var(--prism));opacity:.3}
.card[data-stars="3"] .face::after{content:"";position:absolute;inset:0 -50%;background:linear-gradient(115deg,transparent 38%,var(--sheen),transparent 62%);opacity:.5;animation:sheen 6s ease-in-out infinite;pointer-events:none}
.card.missing{border:1px dashed color-mix(in srgb,var(--ink) 45%,transparent);background:none;box-shadow:none;color:inherit}
.card.missing .face{background:none}
.card.missing .portrait{opacity:.16}
.card.missing .print{background:none}
/* Too narrow to name her in the tray as well, though the name still labels it, and a card has no room for her emblem. */
@media (max-width:259px){
#recipient{display:none}
#purse{flex:1}
#deck{box-sizing:border-box;width:7px;height:10px;overflow:hidden;border:1px solid;border-radius:1px;color:inherit;text-indent:9px}
.tile{gap:2px;height:36px;font-size:12px}
.tile .pixels{width:16px;height:16px}
.print{height:14px;font-size:10px}
.print .pixels{display:none}
}
@media (prefers-reduced-motion:reduce){
#fill{transition:none}
.earned{animation-name:fade}
.beam,#air .pixels,#encore{animation:none}
#air .note{display:none!important}
#air .pixels{opacity:.4;transform:translateY(calc(var(--px)*var(--size,9)*-5))}
.turn{animation:none}
.card[data-stars="3"] .face::after{animation:none}
}
`;

export const PROGRESS_MARKUP = {
  /** Over the backdrop, behind everything else but the encore's sign. */
  lights: `<div id="lights" aria-hidden="true"><div class="beam"></div><div class="beam"></div><div class="beam"></div><i class="lamp"></i><i class="lamp"></i><i class="lamp"></i></div><p id="encore" hidden><b>ENCORE</b><span id="remaining"></span></p>`,
  /** Right behind her. */
  behind: `<canvas id="emblem" class="pixels" aria-hidden="true"></canvas><div id="air" aria-hidden="true"></div>`,
  /** On the front of the stage, under the member picker. */
  front: `<div id="my" hidden><button type="button" id="bar" aria-expanded="false" aria-controls="tray"><span id="level"></span><span id="track"><span id="fill"></span></span><span id="balance"></span></button><button type="button" id="cards"><span id="deck">Cards</span><span id="collected"></span></button></div><ul id="shelf" hidden></ul>`,
  /** Below the stage. */
  pit: `<div id="pit"><canvas id="crowd" aria-hidden="true"></canvas><span id="fans" hidden></span></div>`,
  /** Laid over the view. */
  overlays: `<dialog id="tray" aria-labelledby="recipient"><header><h2 id="recipient"></h2><span id="purse"></span><button type="button" class="close" aria-label="Close gifts">&#215;</button></header><div id="gifts"></div><p id="line"></p></dialog>
<dialog id="binder" aria-labelledby="heading"><header><h2 id="heading"></h2><button type="button" class="close" aria-label="Close photocards">&#215;</button></header><div id="pages" tabindex="0" role="group" aria-labelledby="heading"></div></dialog>`,
} as const;
