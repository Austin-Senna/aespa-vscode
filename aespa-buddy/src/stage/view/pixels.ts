/** Draws the pixel maps from ../pixels.ts and ../emblems.ts onto canvases, one canvas pixel per letter. */
import type { FanTint, Pixels, Tint } from "../pixels.js";
import { make } from "./dom.js";

/** What to draw each letter in, or one color for them all. */
type Colors = Tint | FanTint | string;

/** Draw over a canvas. `lean` pushes the top a pixel sideways, easing to nothing at the foot. */
export function paint(canvas: HTMLCanvasElement, pixels: Pixels, colors: Colors, lean = 0): void {
  const margin = Math.abs(lean);
  // Setting the size also clears what was there.
  canvas.width = pixels[0].length + margin * 2;
  canvas.height = pixels.length;
  const context = canvas.getContext("2d")!;
  pixels.forEach((row, y) => {
    const shift = margin + Math.round(lean * (1 - y / pixels.length));
    [...row].forEach((letter, x) => {
      if (letter !== ".") {
        context.fillStyle = typeof colors === "string" ? colors : colors[letter as keyof typeof colors];
        context.fillRect(x + shift, y, 1, 1);
      }
    });
  });
}

export function drawPixels(pixels: Pixels, colors: Colors, lean?: number): HTMLCanvasElement {
  const canvas = make("canvas", "pixels");
  paint(canvas, pixels, colors, lean);
  return canvas;
}
