/** Draws the fans in front of the stage, a few times a second. */
import { CROWD_FPS, crowdPose, seatFans, type Pose, type Spot } from "../crowd.js";
import type { Mood } from "../mood.js";
import { FAN_LOOKS, type FanTint } from "../pixels.js";
import { element, still } from "./dom.js";
import { drawPixels } from "./pixels.js";

/** Each row back is this much dimmer, down to a limit. */
const ROW_FADE = 0.12;
const DIMMEST = 0.45;

export interface Crowd {
  setTints(tints: readonly FanTint[]): void;
  setFans(fans: number): void;
  /** In an encore the lights stay up and nobody stands still while she is awake. */
  draw(mood: Mood, encore: boolean, now: number): void;
}

export function mountCrowd(): Crowd {
  const canvas = element<HTMLCanvasElement>("crowd");
  const label = element("fans");
  const context = canvas.getContext("2d")!;
  let tints: readonly FanTint[] = [];
  /** Every kind of fan drawn so far, by look, color, light and lean. */
  const stamps = new Map<string, HTMLCanvasElement>();
  let fans = 0;
  let spots: readonly Spot[] = [];
  /** What the canvas shows now, so it is redrawn only when that changes. */
  let shown = "";

  const seat = () => {
    const { clientWidth, clientHeight } = canvas;
    // Setting the size clears the canvas, so what it shows is forgotten too.
    canvas.width = Math.round(clientWidth * devicePixelRatio);
    canvas.height = Math.round(clientHeight * devicePixelRatio);
    spots = clientHeight > 0 ? seatFans(fans, clientWidth, clientHeight) : [];
    shown = "";
  };
  new ResizeObserver(seat).observe(canvas);

  /** The nth fan, always with the same look and the same color of lightstick. */
  const stampOf = (fan: number, { lean, light }: Pose): HTMLCanvasElement => {
    const looks = FAN_LOOKS[light];
    const look = fan % looks.length;
    // Moving on by one more each time round, so a look does not always carry the same color.
    const color = (fan + Math.floor(fan / tints.length)) % tints.length;
    const key = `${look}/${color}/${light}/${lean}`;
    let stamp = stamps.get(key);
    if (!stamp) {
      stamp = drawPixels(looks[look], tints[color], lean);
      stamps.set(key, stamp);
    }
    return stamp;
  };

  return {
    setTints(next) {
      tints = next;
      stamps.clear();
      shown = "";
    },
    setFans(count) {
      if (count !== fans) {
        fans = count;
        label.textContent = `${count.toLocaleString()} fans`;
        label.hidden = false;
        seat();
      }
    },
    draw(mood, encore, now) {
      const step = still || mood === "sleep" ? 0 : Math.floor((now / 1000) * CROWD_FPS);
      const next = `${mood}/${encore}/${step}`;
      if (shown === next || spots.length === 0 || tints.length === 0) {
        return;
      }
      shown = next;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      context.imageSmoothingEnabled = false;
      // From the back, so each row stands in front of the one behind it.
      for (let fan = spots.length - 1; fan >= 0; fan--) {
        const { x, y, scale, row } = spots[fan];
        const pose = crowdPose(mood, fan, step, encore);
        const stamp = stampOf(fan, pose);
        context.globalAlpha = Math.max(DIMMEST, 1 - row * ROW_FADE);
        context.drawImage(stamp, x - Math.abs(pose.lean) * scale, y - pose.lift * scale, stamp.width * scale, stamp.height * scale);
      }
    },
  };
}
