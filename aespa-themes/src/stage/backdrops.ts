/** The stage backdrop for each era: the aespa fansite's era colors and shader field. No vscode or DOM imports here. */

/** Shader fields. The index is the uniform the shader branches on, so the order must match `field()` in view/shader.ts. */
export const PATTERNS = ["liquid", "stars", "pixels", "dusk", "beams", "orbits", "cyc", "tread", "stripes", "bubbles", "hearts", "ice", "haze", "panes", "fade", "sky", "arena", "steel", "syrup", "waves"] as const;
export type Pattern = (typeof PATTERNS)[number];

export interface Backdrop {
  /** Dominant field color. */
  a: string;
  /** Secondary field color. */
  b: string;
  /** Highlight; also the rim light on the crew. */
  glow: string;
  /** Text color that reads on the field. */
  ink: string;
  /** How the shader lights the field. */
  mode: 0 | 1 | 2 | 3;
  pattern: Pattern;
}

export const BACKDROPS: Readonly<Record<string, Backdrop>> = {
  "black-mamba": { a: "#14082E", b: "#7B2FD0", glow: "#7CFFB0", ink: "#F3EFE6", mode: 0, pattern: "arena" },
  "next-level": { a: "#2A1248", b: "#B8447F", glow: "#E8C15A", ink: "#F3EFE6", mode: 0, pattern: "dusk" },
  savage: { a: "#28425F", b: "#BFD6EA", glow: "#FFFFFF", ink: "#F3EFE6", mode: 0, pattern: "liquid" },
  girls: { a: "#17181D", b: "#22E1FF", glow: "#FF2BD6", ink: "#F3EFE6", mode: 1, pattern: "pixels" },
  "my-world": { a: "#F8E9BF", b: "#1F3C7D", glow: "#FFFFFF", ink: "#14203C", mode: 3, pattern: "stripes" },
  drama: { a: "#0A1424", b: "#D3222B", glow: "#FFD58A", ink: "#F3EFE6", mode: 1, pattern: "beams" },
  armageddon: { a: "#0B0F10", b: "#CFE6DA", glow: "#FFFFFF", ink: "#F3EFE6", mode: 1, pattern: "orbits" },
  whiplash: { a: "#F1F2F4", b: "#15161A", glow: "#FFFFFF", ink: "#0B0B10", mode: 3, pattern: "cyc" },
  "dirty-work": { a: "#B34D17", b: "#2E1A10", glow: "#F0C89A", ink: "#F3EFE6", mode: 1, pattern: "steel" },
  "rich-man": { a: "#1D4FC4", b: "#F0BE1B", glow: "#D6261F", ink: "#14120F", mode: 3, pattern: "panes" },
  lemonade: { a: "#2B8FE0", b: "#F7E21A", glow: "#7CFF3B", ink: "#1A1A1E", mode: 3, pattern: "syrup" },
  "kiss-n-tell": { a: "#F6C9D8", b: "#C4262E", glow: "#FFFFFF", ink: "#1A1A1E", mode: 3, pattern: "waves" },
};
