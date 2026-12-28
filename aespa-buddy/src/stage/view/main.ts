/** The stage page: the era's shader field with one of the crew in front, moving to editor activity. Runs in the webview. */
import { FRAME_HEIGHT, FRAME_WIDTH, LOOPS, TRANSITION_FPS, bridge, frameAt } from "../crew.js";
import { EMBLEMS } from "../emblems.js";
import { accompany, cheerBack, feed, moodAt, startPulse, thank, type Mood } from "../mood.js";
import { isEraMove } from "../moves.js";
import type { Tint } from "../pixels.js";
import type { Scene, StageMessage, StageRequest } from "../scene.js";
import { showAir } from "./air.js";
import { loadStrip } from "./cards.js";
import { element, still } from "./dom.js";
import { burst } from "./flight.js";
import { drawPixels } from "./pixels.js";
import { mountProgress, type Seen } from "./progress.js";
import { mountShader, type Palette } from "./shader.js";

declare function acquireVsCodeApi(): { postMessage(message: StageRequest): void; getState(): Seen | undefined; setState(seen: Seen): void };

/** Emblems that fly from her when she is clicked. */
const CHEER_EMBLEMS = 6;

interface Sprite {
  context: CanvasRenderingContext2D;
  strip: HTMLImageElement;
  /** Strip frame on the canvas now, or -1 before the first draw. */
  shown: number;
}

let shader: ReturnType<typeof mountShader> = null;
let shaderTried = false;
const host = acquireVsCodeApi();
let sprite: Sprite | undefined;
/** The sprite on stage. */
let onStage: { era: string; member: string; emblem: Tint } | undefined;
let pulse = startPulse(performance.now());
let mood: Mood = "idle";
/** When the current mood's loop starts, after any in-between frames. */
let moodSince = performance.now();
let crossing: readonly number[] = [];
let crossingSince = 0;
const progress = mountProgress({
  give: (gift) => host.postMessage({ type: "give", gift }),
  cheer: () => {
    pulse = feed(pulse, "win", performance.now());
  },
  thank: () => {
    pulse = thank(pulse, performance.now());
  },
  lastSeen: () => host.getState(),
  see: (seen) => host.setState(seen),
});

const palette = (scene: Scene): Palette => ({ a: scene.backdrop.a, b: scene.backdrop.b, glow: scene.backdrop.glow, mode: scene.backdrop.mode, pattern: scene.pattern });

function showField(scene: Scene): void {
  if (shader) {
    shader.setPalette(palette(scene));
    return;
  }
  // Without WebGL2, or with a shader that will not compile, the stage is the era's flat color.
  document.body.style.background = scene.backdrop.a;
  if (shaderTried) {
    return;
  }
  shaderTried = true;
  try {
    shader = mountShader(element<HTMLCanvasElement>("field"), palette(scene), { reduced: still, coarse: true });
  } catch {
    shader = null;
  }
  element("field").hidden = !shader;
}

function showMember({ crew: era, emblem }: Scene, member: string): void {
  for (const button of element("members").querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.member === member));
  }
  if (onStage?.era === era && onStage.member === member) {
    return;
  }
  onStage = { era, member, emblem };
  const canvas = document.createElement("canvas");
  canvas.width = FRAME_WIDTH;
  canvas.height = FRAME_HEIGHT;
  const crew = element("crew");
  crew.replaceChildren(canvas);
  crew.setAttribute("aria-label", `${member}: cheer with her`);
  showAir(member, emblem);
  sprite = { context: canvas.getContext("2d")!, strip: loadStrip(era, member), shown: -1 };
  progress.setMember(member);
}

function showPicker(scene: Scene): void {
  element("members").replaceChildren(
    ...scene.members.map((member) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = member;
      button.dataset.member = member;
      button.addEventListener("click", () => {
        showMember(scene, member);
        host.postMessage({ type: "member", member });
      });
      return button;
    }),
  );
}

function show(scene: Scene): void {
  const style = document.body.style;
  style.setProperty("--ink", scene.backdrop.ink);
  style.setProperty("--plate", scene.plate);
  style.setProperty("--rim", scene.backdrop.glow);
  style.setProperty("--halo", scene.backdrop.glow);
  element("year").textContent = String(scene.year);
  element("name").textContent = scene.title;
  showField(scene);
  progress.setScene(scene);
  showPicker(scene);
  showMember(scene, scene.member);
  document.body.dataset.ready = "";
}

function draw(now: number): void {
  const next = moodAt(pulse, now);
  if (next !== mood) {
    crossing = still ? [] : bridge(mood, next);
    crossingSince = now;
    moodSince = now + (crossing.length * 1000) / TRANSITION_FPS;
    mood = next;
    document.body.dataset.mood = mood;
  }
  if (sprite && sprite.strip.complete && sprite.strip.naturalWidth > 0) {
    const step = Math.floor(((now - crossingSince) / 1000) * TRANSITION_FPS);
    const frame = step < crossing.length ? crossing[step] : frameAt(LOOPS[mood], still ? 0 : (now - moodSince) / 1000);
    if (frame !== sprite.shown) {
      sprite.shown = frame;
      sprite.context.clearRect(0, 0, FRAME_WIDTH, FRAME_HEIGHT);
      sprite.context.drawImage(sprite.strip, frame * FRAME_WIDTH, 0, FRAME_WIDTH, FRAME_HEIGHT, 0, 0, FRAME_WIDTH, FRAME_HEIGHT);
    }
  }
  progress.draw(mood, now);
  requestAnimationFrame(draw);
}

addEventListener("message", (event: MessageEvent<StageMessage>) => {
  const message = event.data;
  if (message.type === "scene") {
    show(message.scene);
  } else if (message.type === "activity") {
    pulse = feed(pulse, message.activity, performance.now());
  } else if (message.type === "claude") {
    pulse = accompany(pulse, message.working, performance.now());
  } else if (message.type === "album") {
    progress.setAlbum(message.album);
  } else if (message.type === "membership") {
    progress.setMembership(message.membership);
  }
});
element("crew").addEventListener("click", () => {
  const cheered = cheerBack(pulse, performance.now());
  if (cheered === pulse || !onStage) {
    return;
  }
  pulse = cheered;
  if (!still) {
    const { left, top, width, height } = element("spot").getBoundingClientRect();
    const { member, emblem } = onStage;
    burst(
      Array.from({ length: CHEER_EMBLEMS }, () => drawPixels(EMBLEMS[member], emblem)),
      { x: left + width / 2, y: top + height * 0.45 },
      width * 0.45,
    );
  }
});
for (const button of document.querySelectorAll<HTMLButtonElement>("header button")) {
  const go = button.dataset.era;
  if (isEraMove(go)) {
    button.addEventListener("click", () => host.postMessage({ type: "era", go }));
  }
}
requestAnimationFrame(draw);
host.postMessage({ type: "ready" });
