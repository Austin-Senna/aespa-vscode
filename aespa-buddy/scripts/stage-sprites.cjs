// Draws the stage crew: every sprite strip in media/stage, plus sprites.json describing them.
// Drawn entirely by code: vector parts rasterised straight to pixels, no anti-aliasing, no source images.
// A character is a recipe (see ERAS). Everything above ERAS is shared. Run: npm run stage:sprites
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const W = 96, H = 96;
const HEAD = [48, 40], BODY = [48, 63]; // origins of head space (between the eyes) and body space (base of the neck)
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

// ---------- Materials: six tones, dark to bright ----------
const INK = 0, DEEP = 1, SHADE = 2, BASE = 3, LIGHT = 4, SHINE = 5;
const M = {
  espresso: ["#120b0a", "#231816", "#352724", "#4a3834", "#6d554d", "#b89a8c"],
  coal:     ["#07090d", "#10141b", "#1b212b", "#2a323f", "#485870", "#a9c0da"],
  jet:      ["#08080a", "#131317", "#202126", "#303238", "#535763", "#b4bac8"],
  coral:    ["#75303a", "#b9596a", "#dd7781", "#f0928f", "#ffb3aa", "#ffe2d8"],
  peach:    ["#7c4038", "#bd705e", "#df927b", "#f0ac8e", "#fbc9ac", "#ffecdc"],
  orange:   ["#7a2604", "#c04604", "#e66808", "#fb8412", "#ffab3c", "#ffe094"],
  cocoa:    ["#1c0d0d", "#331b1b", "#4d2c2a", "#683f3b", "#8f5f57", "#dba696"],
  midnight: ["#070913", "#101526", "#1b2238", "#29324e", "#4a5a86", "#a9bbe8"],
  cloud:    ["#8d8a94", "#b9b6c0", "#d3d1d9", "#eceaef", "#f8f7fa", "#ffffff"],
  denim:    ["#10131c", "#1f2533", "#2d3547", "#3f495e", "#5c6880", "#98a6bd"],
  aqua:     ["#0b3440", "#176577", "#2389a0", "#35b0c8", "#6fd3e2", "#c4f2f7"],
  black:    ["#07070b", "#13141a", "#1e2028", "#2c2f3a", "#454a58", "#7d8596"],
  leather:  ["#07070b", "#15161d", "#22252e", "#323642", "#5a6172", "#e2e9f3"],
  steel:    ["#23262f", "#545b69", "#868f9f", "#b7bfcc", "#dde3eb", "#ffffff"],
  fur:      ["#6b5240", "#a98c6d", "#d0b591", "#ead8bb", "#f8eedb", "#ffffff"],
  graphite: ["#151418", "#2c2a30", "#444147", "#605c63", "#8a858b", "#c4bebf"],
  cobalt:   ["#0c1450", "#152489", "#1f38b8", "#2f52e0", "#5b7cf5", "#b5c6ff"],
  red:      ["#38060b", "#6e0f18", "#9c1a22", "#c92a30", "#ea5148", "#ffa088"],
  gold:     ["#4d2a06", "#8a5512", "#bd8322", "#e9b53c", "#ffdc74", "#fff8d2"],
  porcelain:["#5a3a42", "#ab8086", "#dfbfbc", "#f6e3de", "#fdf1ed", "#ffffff"],
  honey:    ["#5f352e", "#b87c6c", "#e8b8a4", "#f9dac8", "#ffeadd", "#fffaf4"],
  blackMambaNavy:       ["#070813", "#0f1226", "#181c38", "#232848", "#434c82", "#a9b4f0"], // hair: blue-black with a periwinkle gloss
  blackMambaCopper:     ["#3a1714", "#6e3129", "#96503f", "#b86b54", "#d9967a", "#ffdcc6"], // hair: rose copper
  blackMambaCopperDeep: ["#2e1210", "#5a2620", "#7a3c31", "#985141", "#bf7a62", "#f6c8b0"], // hair: the same, darker, for the lengths
  blackMambaPlatinum:   ["#6e5c3c", "#aa966a", "#d6c394", "#efdfb2", "#fbf2d2", "#ffffff"], // hair: pale gold blonde
  blackMambaWine:       ["#17080b", "#2f1217", "#481c24", "#632a35", "#904858", "#e0a0aa"], // hair: dark red-brown
  blackMambaPeriwinkle: ["#161b55", "#2a348e", "#4350bf", "#6474e0", "#97a4f6", "#e4e9ff"], // clothes: blue-violet sequins
  blackMambaLilac:      ["#3a2c5e", "#695796", "#9383bf", "#b8aade", "#d9cff3", "#ffffff"], // clothes: silver-lilac sequins
  blackMambaPink:       ["#6a2450", "#a8447f", "#d268a4", "#ee92c2", "#fbbddc", "#fff0f7"], // clothes: pink sequins
  blackMambaChampagne:  ["#5e3d10", "#9c6e24", "#cb9a40", "#e9c267", "#f9e09a", "#fffbe2"], // clothes: soft gold
  nextLevelRaven:   ["#09080f", "#14121f", "#201d2f", "#2e2a42", "#544a80", "#bfaef2"], // black hair under violet stage light
  nextLevelPlum:    ["#12070c", "#24111a", "#381c29", "#4f2a3a", "#824862", "#e8a4c0"], // dark brown hair under magenta light
  nextLevelLilac:   ["#4d3a5e", "#8c6fa3", "#b897cb", "#dcc0e6", "#f0def5", "#ffffff"], // bleached lilac lengths
  nextLevelScarlet: ["#4a060c", "#8e0f1a", "#c01c27", "#e63338", "#ff6a5c", "#ffc4ae"], // bright red hair
  nextLevelIndigo:  ["#0b0e24", "#1c2350", "#2b3678", "#3e4ea3", "#6b7dd2", "#bccaf8"], // raw blue denim
  nextLevelPlain:   ["#0b0e24", "#3e4ea3", "#3e4ea3", "#3e4ea3", "#3e4ea3", "#3e4ea3"], // flat indigo: a raised upper arm vanishes into the puff behind it
  nextLevelHem:     ["#0b0e24", "#6b7dd2", "#6b7dd2", "#6b7dd2", "#6b7dd2", "#6b7dd2"], // one light row where a denim sleeve starts
  nextLevelTiedye:  ["#16142a", "#322c54", "#4b447a", "#6c649f", "#a097cc", "#e0dcf6"], // washed violet denim
  nextLevelPetal:   ["#7d5a74", "#b993ae", "#dcbdd2", "#f5e2ee", "#fdf4f9", "#ffffff"], // pale pink cotton
  savageWine:   ["#100809", "#201113", "#301b1d", "#432829", "#734643", "#d3a092"], // Savage: black-brown hair with a red cast
  savageNight:  ["#05060d", "#0b0e1c", "#13172b", "#1c223d", "#3450a8", "#86b0ff"], // Savage: black hair and cloth lit by blue
  savageCopper: ["#3d170d", "#70331b", "#964b29", "#ba673a", "#dc9058", "#ffd9a8"], // Savage: copper brown hair
  savageSky:    ["#123a66", "#2566a4", "#3d8dcf", "#5cb2ee", "#94d3fb", "#dcf4ff"], // Savage: Karina's blue jersey
  savageLilac:  ["#2f2258", "#523f8c", "#7560b8", "#9782d8", "#b9a8ee", "#cdbff6"], // Savage: Ningning's violet jersey
  savageWhite:  ["#5d5c78", "#9a9ab8", "#c6c6dc", "#ececf6", "#fbfbff", "#ffffff"], // Savage: Winter's white jersey
  savagePale:   ["#7a4650", "#965560", "#e6bfbb", "#f7e3dd", "#fff3ee", "#ffffff"], // Savage: porcelain hands with a darker outline, so they read against the face
  savageTee:    ["#2a3c82", "#3450a8", "#13172b", "#1c223d", "#3f5dbd", "#9fbcf5"], // Savage: Giselle's sleeves; outline kept light so they stand off her hair
  // girls
  girlsViolet: ["#0a0712", "#171023", "#231934", "#33264b", "#5c4687", "#b9a0ea"],
  girlsAuburn: ["#1f0e0a", "#3e1e15", "#5b2f20", "#78422c", "#a56746", "#ecb890"],
  girlsAsh:    ["#3b332c", "#74685a", "#9a8d7c", "#c0b29e", "#ddd2c0", "#fffaee"],
  girlsRose:   ["#5e2a22", "#9c5144", "#c67561", "#e2957d", "#f6b89c", "#ffe9d8"],
  girlsMauve:  ["#3a3036", "#665862", "#877783", "#a897a2", "#c8b9c1", "#efe5ea"],
  girlsKhaki:  ["#40301a", "#7a6038", "#a08250", "#c4a56c", "#dec48c", "#f7e8bc"],
  girlsTweed:  ["#24221c", "#4a4638", "#777159", "#a39c7e", "#c5bf9f", "#ece7cc"],
  girlsGlove:  ["#0e1016", "#a3aec3", "#363d4e", "#4a5266", "#626c82", "#d5dce8"], // the fist of a leather glove: its edge is the light tone, so it reads against skirt and corset
  girlsCuff:   ["#07070b", "#15161d", "#1c1f27", "#22252e", "#282c37", "#323642"], // dark wrist fold between that sleeve and fist
  myWorldBlonde: ["#3f2715", "#8a6338", "#b98f5a", "#dfbb83", "#f2d9a8", "#fff6de"],
  myWorldRaven:  ["#08070e", "#14121c", "#211e2e", "#302c42", "#534d70", "#b6aee2"],
  myWorldLilac:  ["#3a1c3a", "#8a4a7c", "#b76ba0", "#dc92c2", "#f3bfdd", "#ffe6f4"],
  myWorldWhite:  ["#3d4256", "#8a92a9", "#c2c9d9", "#e8ecf4", "#f9fbfe", "#ffffff"],
  myWorldNavy:   ["#080b16", "#11182c", "#19223d", "#243052", "#3f5382", "#8ea4dc"],
  myWorldPink:   ["#5a0d2a", "#a02350", "#cb3b6c", "#ea5a8a", "#ff8fb0", "#ffd3e0"],
  myWorldSky:    ["#2b4a6a", "#86b8e2", "#9cc9ec", "#b4d9f5", "#cfe7fa", "#eef7ff"],
  myWorldJean:   ["#14243a", "#2a4666", "#3d6288", "#5682aa", "#83abcd", "#c9e0f2"],
  dramaIndigo: ["#060812", "#0d1329", "#151d3b", "#1f2b52", "#3d5594", "#a9c4fb"], // Karina's blue-black hair
  dramaRaven:  ["#07080c", "#121520", "#1d2130", "#2b3044", "#525d78", "#c4d0e8"], // Giselle's greyed blue-black hair
  dramaCoal:   ["#05070a", "#0c1016", "#161b23", "#222933", "#3e5470", "#a4cdf0"], // Ningning's near-black hair, cold blue gloss
  dramaWine:   ["#14080a", "#2c1217", "#432026", "#5e2f37", "#8a4c55", "#dfa0a2"], // Winter's muted wine lengths
  dramaRoot:   ["#0a0506", "#150c0e", "#1f1416", "#2c1d20", "#583a3f", "#d79ca0"], // her black-brown crown
  dramaPatent: ["#05070c", "#111824", "#1d2838", "#2d3d53", "#5d7896", "#e6f2ff"], // glossy blue-lit leather
  dramaKnit:   ["#05060b", "#11141f", "#1b2030", "#283046", "#506084", "#9db0d6"], // matte black jersey
  dramaSky:    ["#063450", "#0d6596", "#1890cb", "#2fb7ee", "#7cdafb", "#dff7ff"], // bright blue denim
  armageddonAsh:    ["#43382c", "#83704f", "#b39d74", "#d8c599", "#eee0ba", "#fffbe6"],
  armageddonLime:   ["#3c4a24", "#7d8f42", "#aebc62", "#d3dc86", "#eaf0ae", "#ffffe0"],
  armageddonMint:   ["#36463a", "#66806a", "#8da88f", "#b3ccb0", "#d3e4cd", "#f6fff2"], // Giselle: pale grey-green ends
  armageddonSilver: ["#2b3232", "#5f6b6c", "#889595", "#afbbb8", "#d2dcd8", "#f9fdfb"], // Winter: neutral silver with a sage cast
  armageddonGreen:  ["#2b4636", "#567c62", "#7fa586", "#a5c8a2", "#c9e2c2", "#f4fff0"], // Winter: green ends
  armageddonRaven:  ["#2b394c", "#0c1016", "#181d26", "#252b36", "#415a78", "#9ccbe4"], // Ningning: true black, blue only in the gloss; the outline is lighter than the hair so it holds on near-black
  armageddonMocha:  ["#1e110d", "#40271f", "#5d3b2e", "#7a5241", "#a07560", "#dcb79c"],
  armageddonBomber: ["#0b0d14", "#1c2130", "#2c3346", "#414b62", "#6f7d99", "#cdd9ea"],
  armageddonCorset: ["#14151b", "#30333e", "#4b4f5e", "#686d7f", "#9298aa", "#dfe4ee"],
  armageddonHoodie: ["#0d0f15", "#20242d", "#333947", "#485062", "#717b90", "#b9c4d6"], // Winter: charcoal, a step greyer than the bomber
  richManPink: ["#430d33", "#8c2369", "#c43d99", "#e862bb", "#ff9fdc", "#ffe6f6"],
  richManWine: ["#1e060b", "#3f0d17", "#5e1622", "#80242f", "#a33a45", "#e6a5a0"],
  richManLime: ["#2b321f", "#5d6a42", "#96a268", "#d2d49a", "#eaecc0", "#fbfde4"],
  richManMoss: ["#10150f", "#1c241b", "#2a3527", "#3a4834", "#586a4d", "#9fb088"],
  richManNavy: ["#0a0d1c", "#161c38", "#212a52", "#303c70", "#5563a0", "#b9c6f2"],
  richManUmber: ["#140a0a", "#281413", "#40211e", "#58302b", "#804c42", "#c69280"],
  richManSnow: ["#5d7f86", "#93b9be", "#bddcde", "#e2f3f3", "#f6fdfd", "#ffffff"],
  richManFrost: ["#5d7f86", "#93b9be", "#aed0d3", "#c6e2e4", "#d6ecec", "#f6fdfd"], // the snow fur one step down, for the coat behind the arms
  richManGloss: ["#50607e", "#15161d", "#242833", "#363c4b", "#66758f", "#e4efff"], // black leather whose outline is blue-grey, so a dark sleeve keeps its edge on any backdrop
  richManCollar: ["#50607e", "#66758f", "#242833", "#2b303d", "#363c4b", "#e4efff"], // same leather, cut edge light
  richManRim: ["#3a3440", "#3a3440", "#8f8a98", "#a29ba6", "#d8d4dc", "#ffffff"],
  lemonadePink:     ["#6b0f3f", "#bb2a78", "#e04c9b", "#f971b6", "#ffa3d2", "#ffe3f2"],
  lemonadeViolet:   ["#180a36", "#32126a", "#4a1c96", "#6730c2", "#9160e6", "#d8bcff"],
  lemonadePlatinum: ["#54432f", "#a68e6c", "#d3bf9a", "#f0e2c2", "#fcf4de", "#ffffff"],
  lemonadeYellow:   ["#5e4200", "#b98c04", "#e6bf10", "#fde22c", "#fff170", "#fffcd6"],
  lemonadeWine:     ["#2a0509", "#5a0e18", "#821722", "#a82430", "#d4505a", "#ffb9b4"],
  lemonadeShirt:    ["#4a5876", "#8fa0c0", "#bccae2", "#e2eaf7", "#f6f9fe", "#ffffff"],
  lemonadeLime:     ["#4a5a06", "#86a010", "#a9c81c", "#cbe838", "#e6fa7c", "#fbffd4"],
  lemonadeRoyal:    ["#071a3a", "#0d3572", "#144f9e", "#2070cc", "#5aa4f0", "#cfe8ff"],
  lemonadeCandy:    ["#6e1238", "#d23a80", "#ec7f9f", "#f9a9bb", "#ffd0d8", "#fff2f4"],
  kissNTellRaven:   ["#07080c", "#11131a", "#1c1f29", "#2a2e3b", "#4b5266", "#b9c4dc"],
  kissNTellBlonde:  ["#7a5a2c", "#c09a58", "#e2c47e", "#f6e0a2", "#fff1c8", "#fffdf2"],
  kissNTellMocha:   ["#0e0908", "#1b110e", "#291a16", "#3b2721", "#5e443a", "#c9a68f"],
  kissNTellCaramel: ["#2a1810", "#4a3020", "#6a4a31", "#8b6745", "#b3906a", "#e8cfa8"],
  kissNTellYellow:  ["#5c4a06", "#ad8f0c", "#dcbc1a", "#f8de34", "#fff074", "#fffbc8"],
  kissNTellPink:    ["#5a1838", "#a83a6c", "#d65f94", "#f28ab4", "#ffb8d2", "#ffe6ef"],
  kissNTellWhite:   ["#4b4a5c", "#9b9bb0", "#c9cad8", "#eceef5", "#fbfcff", "#ffffff"],
  kissNTellSky:     ["#22344e", "#486894", "#6f94c0", "#9bbcdf", "#c8def2", "#f2faff"],
  kissNTellPlum:    ["#250a24", "#4a1746", "#702768", "#973e8c", "#c06cb4", "#f0bce6"],
};
for (const k in M) M[k] = M[k].map(rgb);

// ---------- Geometry ----------
const curve = (p, closed = false, n = 8) => { // Catmull-Rom through the points
  const out = [], N = p.length, at = (i) => (closed ? p[(i + N) % N] : p[Math.max(0, Math.min(N - 1, i))]);
  for (let i = 0; i < (closed ? N : N - 1); i++) for (let k = 0; k < n; k++) {
    const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)));
  }
  if (!closed) out.push(p[N - 1]);
  return out;
};
const inPoly = (pts) => Object.assign((x, y) => {
  let h = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) h = !h;
  }
  return h;
}, { box: bounds(pts, 1) });
const blob = (pts) => inPoly(curve(pts, true));
const ell = (cx, cy, rx, ry = rx) => Object.assign((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, { box: [cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1] });
const flip = (pts) => pts.map(([x, ...r]) => [-x, ...r]);
const lerpAt = (w, t) => { const f = t * (w.length - 1), i = Math.min(w.length - 2, Math.floor(f)); return w[i] + (w[i + 1] - w[i]) * (f - i); };
// Variable-width tube along a curve. Returns null outside, else position across (nx, ny in -1..1) and along (t).
const bounds = (pts, m = 0) => { const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]); return [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m]; };
const tube = (pts, widths) => {
  const c = curve(pts, false, 6), n = c.length - 1, w = c.map((_, i) => lerpAt(widths, i / n)), box = bounds(c, Math.max(...widths) + 1);
  const f = (x, y) => {
    if (x < box[0] || y < box[1] || x > box[2] || y > box[3]) return null;
    let best = 1.0001, hit = null;
    for (let i = 0; i < n; i++) {
      const [ax, ay] = c[i], bx = c[i + 1][0] - ax, by = c[i + 1][1] - ay;
      const k = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1)));
      const r = w[i] + (w[i + 1] - w[i]) * k, dx = x - ax - bx * k, dy = y - ay - by * k, d = Math.hypot(dx, dy) / r;
      if (r >= 0.35 && d < best) { best = d; hit = { nx: dx / r, ny: dy / r, t: (i + k) / n, w: r }; }
    }
    return hit;
  };
  return Object.assign(f, { box });
};

// ---------- Canvas ----------
class Canvas {
  constructor() { this.px = Array(W * H).fill(null); this.tag = Array(W * H).fill(null); this.ink = Array(W * H).fill(null); }
  put(x, y, c, tag, ink) { if (c && x >= 0 && y >= 0 && x < W && y < H) { const i = y * W + x; this.px[i] = c; this.tag[i] = tag; if (ink) this.ink[i] = ink; } }
  tagAt(x, y) { return x >= 0 && y >= 0 && x < W && y < H ? this.tag[y * W + x] : null; }
  // shape(u, v) -> falsy or info; tone(info, u, v) -> ramp index or colour. Edge pixels take `edge`.
  part(tf, shape, ramp, tone, { edge = DEEP, tag = "body", clip } = {}) {
    const info = new Map(), b = shape.box, k4 = b && [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].map((q) => tf.fwd(...q)), pb = b ? bounds(k4, 1) : [-1, -1, W, H];
    for (let y = Math.max(-1, Math.floor(pb[1])); y <= Math.min(H, pb[3]); y++) for (let x = Math.max(-1, Math.floor(pb[0])); x <= Math.min(W, pb[2]); x++) { const [u, v] = tf.inv(x + 0.5, y + 0.5), q = shape(u, v); if (q) info.set((y + 1) * 128 + x + 1, [q, u, v]); }
    const has = (x, y) => info.has((y + 1) * 128 + x + 1), todo = [];
    for (const [k, [q, u, v]] of info) {
      const x = (k % 128) - 1, y = (k >> 7) - 1;
      if (clip && !clip.includes(this.tagAt(x, y))) continue;
      let c = tone(q, u, v);
      if (edge !== null && (!has(x - 1, y) || !has(x + 1, y) || !has(x, y - 1) || !has(x, y + 1))) c = edge;
      todo.push([x, y, typeof c === "number" ? ramp[c] : c]);
    }
    for (const [x, y, c] of todo) this.put(x, y, c, tag, ramp[INK]);
  }
  stamp(tf, u, v, rows, key, tag = "face") { // small hand-set pixels: moved with the part, never rotated
    const [x, y] = tf.fwd(u, v), x0 = Math.round(x - rows[0].length / 2), y0 = Math.round(y - rows.length / 2);
    rows.forEach((r, j) => [...r].forEach((ch, i) => this.put(x0 + i, y0 + j, key[ch], tag, key.ink)));
  }
}
const place = ([ox, oy], deg, dx, dy, pivot) => {
  const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return {
    fwd: (u, v) => { v -= pivot; return [ox + dx + u * c - v * s, oy + dy + pivot + u * s + v * c]; },
    inv: (x, y) => { x -= ox + dx; y -= oy + dy + pivot; return [x * c + y * s, pivot - x * s + y * c]; },
  };
};

// ---------- Hair ----------
// A lock is [points, widths]. Light falls from the upper left; every lock is shaded as its own tube, then gets a gloss band.
const CAP = [[0, -30], [-6, -32.4], [-16, -30], [-24.4, -21], [-27.6, -7], [-26, 9], [-14, 18], [14, 18], [26, 9], [27.6, -7], [24.4, -21], [16, -30], [6, -32.4]];
const SCALP = [[0, -29.6], [-6, -32.4], [-16, -30], [-24.4, -21], [-27, -8], [-22, -8], [-17, -15], [-8, -20], [8, -20], [17, -15], [22, -8], [27, -8], [24.4, -21], [16, -30], [6, -32.4]];
const both = (list) => [...list, ...list.map(([p, w]) => [flip(p), w])];
// Points above the jaw follow the head; points below it are given as they hang on screen (see hang()).
const HAIR = {
  karinaWhiplash: { // centre parting, temple points, everything streaming to the viewer's right
    back: [
      [[[14, -6], [27, 6], [35, 21], [41, 29], [48, 34]], [8, 9, 7, 5, 0.4]], [[[16, 2], [26, 18], [33, 34], [42, 48]], [9, 9, 7, 0.4]], [[[9, 8], [19, 28], [25, 44], [32, 58]], [9, 9, 6, 0.4]], [[[-19, -4], [-24, 16], [-23, 34], [-18, 56]], [9, 9, 8, 2]],
    ],
    front: [
      [[[1, -29], [13, -29], [23, -18], [26, -3], [28, 9], [34, 19], [42, 24]], [3, 6, 7, 6, 5, 3.6, 0.3]], [[[-1, -29], [-13, -29], [-23, -18], [-26, -1], [-25, 15], [-23, 27], [-18, 34]], [3, 6, 7, 6, 5, 3.4, 0.3]],
      [[[1, -26], [9, -22], [16, -12], [18.6, -1], [19, 8]], [2.5, 5.4, 5.4, 3.6, 0.3]], [[[-1, -26], [-9, -22], [-16, -12], [-19.4, 2], [-15.6, 20]], [2.5, 5.4, 5.4, 4, 0.3]],
    ],
  },
  giselleWhiplash: { // clean centre curtain, sweeping out to both sides
    back: [
      [[[-14, 0], [-24, 20], [-30, 34], [-39, 46]], [9, 9, 7, 0.4]], [[[-10, 6], [-18, 28], [-24, 42], [-30, 56]], [9, 9, 6, 0.4]], [[[14, 0], [24, 22], [28, 38], [35, 52]], [9, 9, 7, 0.4]], [[[8, 6], [16, 30], [20, 46], [24, 60]], [9, 9, 6, 0.4]],
    ],
    front: [
      [[[1, -29], [13, -28], [23, -17], [26, 0], [27, 18], [31, 34], [38, 43]], [3, 6, 7, 6, 5.6, 4.6, 0.3]], [[[-1, -29], [-13, -28], [-23, -17], [-26, 0], [-27, 15], [-32, 27], [-42, 34]], [3, 6, 7, 6, 5.6, 4.6, 0.3]],
      [[[0, -25], [9, -22], [17, -12], [20.4, 2], [21.6, 18], [23, 32]], [2.5, 5, 5.4, 4, 3.4, 0.3]], [[[0, -25], [-9, -22], [-17, -12], [-20.4, 2], [-21.4, 16], [-25, 30]], [2.5, 5, 5.4, 4, 3.4, 0.3]],
    ],
  },
  winterWhiplash: { // full bob, off-centre crown, long clumped bangs, tips curling in at the jaw
    back: [[[[14, 6], [22, 17], [21, 24], [27, 30]], [8, 7, 4.6, 0.3]], [[[6, 8], [11, 20], [13, 30]], [8, 6, 0.3]], [[[-14, 2], [-22, 13], [-27, 21]], [8, 6, 0.3]], [[[-21, -5], [-28, 5], [-34, 8]], [7, 4.6, 0.3]]],
    front: [
      [[[8, -29], [17, -28], [25, -16], [27.4, -2], [26, 10], [21, 19], [13, 23]], [3, 6, 7, 6.6, 5.4, 3.4, 0.3]], [[[6, -30], [-9, -31], [-22, -21], [-27.4, -5], [-26, 9], [-31, 17]], [3, 6, 7.4, 6.6, 5, 0.3]],
      [[[8, -28], [15, -20], [19.6, -9], [21, 3], [17, 17]], [3, 6, 5.6, 4, 0.3]], [[[6, -28], [-7, -27], [-18, -16], [-22, 0], [-20, 12], [-13.6, 21]], [3, 6, 6, 4.4, 3.4, 0.3]],
      [[[7, -28], [-4, -22], [-11, -12], [-14, -1]], [3, 6.4, 5, 0.3]], [[[7, -28], [2, -18], [-1.6, -7], [-3, 4]], [3, 5.6, 4, 0.3]], [[[8, -28], [9, -18], [7.4, -7], [5, 3]], [3, 5.4, 3.8, 0.3]],
    ],
  },
  ningningWhiplash: { // slicked back; the ponytail hangs from the body so the hand can hold it
    slick: true, back: [],
    tail: [[[[-2, -8], [-17, -8], [-31, -5], [-41, 1], [-49, 13]], [5, 5.6, 4.8, 4.4, 0.4]], [[[-2, -3], [-15, -2], [-30, 0], [-39, 10], [-41, 25]], [5, 5, 4.4, 4, 0.4]]],
    tailLoose: [[[[-4, -8], [-20, -5], [-31, 5], [-35, 19], [-43, 29]], [5, 6, 5.4, 4.4, 0.4]], [[[-4, -4], [-18, 0], [-27, 11], [-30, 25], [-36, 36]], [5, 5.4, 5, 4, 0.4]]],
    front: both([[[[0, -30], [-12, -29.6], [-21, -20], [-24.4, -8], [-24, 1]], [2.6, 5.6, 6, 4, 0.6]], [[[0, -25], [-8, -24], [-16, -17], [-20.6, -8], [-21, 0]], [2.6, 5, 5, 3, 0.4]]]),
  },
  karinaDirty: { // short bob, forehead open, one side tucked behind the ear and kicked out, the other hanging long
    back: [[[[14, 4], [22, 13], [26, 21], [36, 25]], [8, 7, 5, 0.3]], [[[8, 8], [16, 19], [25, 31]], [8, 6, 0.3]], [[[-12, 4], [-20, 18], [-19, 34]], [8, 7, 0.3]]],
    front: [
      [[[-2, -29], [12, -30.6], [24, -20], [27.6, -5], [30, 6], [40, 11]], [3, 6.4, 7.4, 6, 4.6, 0.3]], [[[-3, -29], [-14, -29], [-24, -18], [-27, 0], [-26, 16], [-28, 31]], [3, 6, 7, 6, 5, 0.3]],
      [[[-2, -27], [8, -24], [17, -15], [21.4, -6], [23, 2]], [3, 5.8, 5.8, 3.8, 0.4]], [[[-3, -27], [-11, -21], [-18, -10], [-20, 5], [-19, 26]], [3, 5.4, 5.4, 4, 0.3]],
    ],
  },
  winterDirty: { // big soft waves pushed over to one side, ear showing
    back: [
      [[[14, 2], [27, 13], [28, 25], [37, 33], [46, 29]], [8, 8.4, 7, 5, 0.4]], [[[8, 6], [20, 21], [21, 34], [31, 43], [36, 53]], [8, 8, 6.6, 5, 0.4]], [[[-13, 4], [-22, 19], [-19, 33], [-28, 46]], [8, 7.4, 6, 0.4]],
    ],
    front: [
      [[[-3, -29], [11, -31], [24, -21], [26, -9], [32, 2], [30, 13], [38, 21], [46, 21]], [3, 6.4, 7.6, 6.4, 6, 5.4, 4, 0.3]], [[[-4, -29], [-16, -29.6], [-26, -19], [-26, -6], [-30.4, 6], [-25, 17], [-30, 28], [-23, 38]], [3, 6, 7, 6, 5.6, 5, 4, 0.3]],
      [[[-3, -27], [8, -25], [16, -18], [20.4, -11], [23, -3]], [3, 5.8, 5.8, 4.6, 0.5]], [[[-4, -27], [-13, -22], [-19, -12], [-20, -2], [-23, 8], [-19, 20]], [3, 5.4, 5.4, 4, 3.6, 0.3]],
    ],
  },
  giselleDirty: { // see-through bangs, one side over the shoulder, the rest streaming right
    back: [[[[14, 0], [27, 18], [35, 32], [44, 45]], [9, 9, 7, 0.4]], [[[9, 7], [20, 28], [26, 43], [33, 58]], [9, 9, 7, 0.4]], [[[-12, 4], [-19, 24], [-20, 46]], [8, 7, 0.4]]],
    front: [
      [[[0, -29], [14, -28], [24, -17], [27, 0], [28, 15], [35, 27], [45, 35]], [3, 6, 7, 6, 5.6, 4.6, 0.3]], [[[-2, -29], [-14, -28], [-24, -17], [-27, 0], [-25, 16], [-22, 30], [-19, 43]], [3, 6, 7, 6, 5.4, 4, 0.3]],
      [[[1, -26], [12, -20], [18.6, -9], [21, 4], [20.6, 17]], [2.6, 5.4, 5.4, 3.6, 0.3]], [[[-2, -26], [-10, -21], [-17.6, -11], [-20.6, 2], [-17, 24]], [2.6, 5.4, 5.4, 3.8, 0.3]],
      [[[-2, -27], [-8, -17], [-11.6, -8], [-13, 1.6]], [2.6, 4.6, 3.6, 0.3]], [[[-3, -26], [-4.4, -17], [-3.6, -9], [0, -3.6]], [2.6, 3.4, 2.4, 0.3]], [[[1, -27], [9, -19], [13.4, -9], [12, 0.4]], [2.6, 4.6, 3.4, 0.3]],
    ],
  },
  ningningDirty: { // sleek, heavy, centre parted, falling in front of one shoulder
    back: [[[[14, 0], [24, 20], [28, 36], [34, 52]], [9, 9, 7, 0.4]], [[[-12, 0], [-22, 22], [-28, 38], [-37, 53]], [9, 9, 7, 0.4]]],
    front: [
      [[[1, -29], [13, -28.6], [23, -18], [26, -1], [26, 16], [28, 30], [31, 42]], [3, 6, 7, 6, 5, 4, 0.3]], [[[-1, -29], [-13, -28.6], [-23, -18], [-26, -1], [-25, 18], [-26, 34], [-33, 49]], [3, 6, 7, 6, 6.2, 5, 0.3]],
      [[[1, -25], [9, -22.6], [17, -12], [20, 3], [20, 17]], [2.6, 5, 5.4, 3.6, 0.3]], [[[-1, -25], [-9, -22.6], [-17, -12], [-20, 3], [-17, 29]], [2.6, 5, 5.4, 4, 0.3]],
    ],
  },
  blackMambaKarinaHair: { // long and dead straight, one side tucked behind the ear, the other a sheet in front of the shoulder
    back: [[[[14, 0], [22, 20], [24, 38], [24, 56]], [9, 9, 8, 3]], [[[-12, 0], [-21, 22], [-23, 40], [-23, 56]], [9, 9, 8, 3]]],
    front: [
      [[[-3, -29], [10, -30.4], [22, -21], [26.4, -8], [25, 3]], [3, 6.2, 7, 5, 0.4]], [[[-4, -29], [-15, -29], [-24, -18], [-27, -1], [-26.4, 16], [-25.6, 32], [-25, 50]], [3, 6, 7, 6, 5.6, 5, 0.3]],
      [[[-3, -27], [7, -25], [16, -17], [20.6, -9], [22, -2]], [3, 5.6, 5.6, 4, 0.4]], [[[-4, -27], [-12, -22], [-18.6, -12], [-20.4, 2], [-19.4, 18], [-19, 32]], [3, 5.4, 5.4, 4, 3.6, 0.3]],
    ],
  },
  blackMambaGiselleHair: { // centre parting pulled back off the forehead, then soft S-waves over both shoulders
    back: [[[[14, 0], [24, 18], [27, 34], [34, 48]], [9, 9, 7, 0.4]], [[[-14, 0], [-24, 18], [-27, 34], [-34, 48]], [9, 9, 7, 0.4]]],
    front: [
      [[[1, -29], [13, -28.6], [23, -18], [26.4, -5], [25.6, 7], [29.6, 17], [25.6, 28], [30.6, 38], [28, 47]], [3, 6, 7, 6, 5, 5.4, 5, 4.4, 0.3]], [[[-1, -29], [-13, -28.6], [-23, -18], [-26.4, -5], [-25.6, 7], [-29.6, 17], [-25.6, 28], [-30.6, 38], [-28, 47]], [3, 6, 7, 6, 5, 5.4, 5, 4.4, 0.3]],
      [[[1, -25], [9, -23], [17, -15], [21, -6], [22.4, 2]], [2.6, 5, 5.2, 3.6, 0.4]], [[[-1, -25], [-9, -23], [-17, -15], [-21, -6], [-22.4, 2]], [2.6, 5, 5.2, 3.6, 0.4]],
    ],
  },
  blackMambaWinterHair: { // a big crimped mane: off-centre parting, zigzag waves spreading wide and long on both sides
    back: [
      [[[14, 2], [28, 14], [27, 26], [35, 36], [32, 48]], [8, 8.4, 7.4, 6, 0.4]], [[[8, 6], [19, 22], [18, 36], [24, 50]], [8, 8, 7, 0.4]],
      [[[-14, 2], [-28, 14], [-27, 26], [-33, 36], [-31, 48]], [8, 8.4, 7.4, 6, 0.4]], [[[-8, 6], [-19, 22], [-18, 36], [-24, 50]], [8, 8, 7, 0.4]],
      [[[0, 8], [0, 20], [0, 32]], [12, 13, 11]],
    ],
    front: [
      [[[5, -29], [16, -29.4], [25.6, -19], [26.4, -6], [31, 5], [27, 16], [33, 27], [29, 38], [34, 47]], [3, 6, 7, 6.4, 6, 5.6, 5, 4, 0.3]], [[[3, -29.6], [-10, -31], [-23, -22], [-27, -7], [-31.4, 5], [-27, 16], [-32, 27], [-28, 38], [-32, 47]], [3, 6.4, 7.4, 6.4, 6, 5.6, 5, 4, 0.3]],
      [[[5, -27], [12, -23], [18.6, -14], [20, -4], [23, 6], [19.6, 18]], [3, 5.4, 5.4, 4, 3.6, 0.3]], [[[3, -27.6], [-8, -24], [-17, -15], [-20.4, -3], [-23, 8], [-19.6, 20]], [3, 6, 5.8, 4.4, 3.6, 0.3]],
    ],
  },
  blackMambaNingningHair: { // slicked centre parting, ears showing, low ponytail hanging behind one shoulder
    slick: true, back: [],
    tail: [[[[2, -8], [13, -6], [21, 3], [24, 17], [22, 31]], [5, 6, 5.6, 4.8, 0.4]], [[[2, -4], [10, -1], [16, 9], [18, 23], [15, 35]], [5, 5.4, 5, 4, 0.4]]],
    tailLoose: [[[[2, -8], [13, -6], [21, 3], [24, 17], [22, 31]], [5, 6, 5.6, 4.8, 0.4]], [[[2, -4], [10, -1], [16, 9], [18, 23], [15, 35]], [5, 5.4, 5, 4, 0.4]]],
    front: both([[[[0, -30], [-12, -29.6], [-21, -20], [-24.4, -8], [-24, 1]], [2.6, 5.6, 6, 4, 0.6]], [[[0, -25], [-8, -24], [-16, -17], [-20.6, -8], [-21, 0]], [2.6, 5, 5, 3, 0.4]]]),
  },
  nextLevelKarinaHair: { // centre parting, slicked into two high tails that hang clear of the shoulders
    slick: true,
    back: both([
      [[[21, -20], [30, -25], [35.6, -14], [36, 6], [35, 28], [37.6, 50]], [3, 4.6, 5.6, 5.6, 5, 0.4]], [[[24, -17], [31, -13], [33, 4], [31.4, 24], [29, 42]], [3, 4, 4.6, 4, 0.4]],
    ]),
    front: both([[[[0, -30], [-11, -30], [-20, -22], [-24, -12], [-24, 0]], [2.6, 5.4, 6, 4.4, 0.6]], [[[0, -24.6], [-8, -22.6], [-16, -16.4], [-22, -6]], [2.6, 5.4, 5, 1]]]),
  },
  nextLevelGiselleHair: { // half-up knot at the back of the crown, see-through bangs, straight lengths to the waist
    back: [
      [[[15, 0], [24, 18], [27, 38], [30, 58]], [9, 8, 7, 0.4]], [[[9, 6], [17, 28], [19, 44], [20, 60]], [9, 8, 6, 0.4]], [[[-15, 0], [-24, 18], [-27, 36], [-31, 52]], [9, 8, 7, 0.4]], [[[-9, 6], [-17, 28], [-20, 44], [-21, 60]], [9, 8, 6, 0.4]],
    ],
    front: [
      [[[20, -24], [26, -26.6], [28, -24]], [6, 6.6, 6]],
      [[[0, -29], [13, -29], [23, -19], [26, -3], [25.6, 14], [26, 30], [27, 42]], [3, 6, 7, 5.4, 4.4, 3.6, 0.3]], [[[0, -29], [-13, -29], [-23, -19], [-26, -3], [-25.6, 14], [-26, 28], [-28, 38]], [3, 6, 7, 5.4, 4.4, 3.6, 0.3]],
      [[[2, -27], [12, -20], [18.4, -10], [20, 0]], [2.6, 5.4, 4.6, 0.3]], [[[-2, -27], [-12, -20], [-18.4, -10], [-20, 0]], [2.6, 5.4, 4.6, 0.3]],
      [[[0, -27], [-7, -18], [-10, -9], [-11, -1]], [2.6, 4.6, 3.8, 0.3]], [[[1, -27], [8, -18], [11, -9], [11, -1.4]], [2.6, 4.6, 3.8, 0.3]], [[[0, -27], [0, -18], [-1, -9], [-1.6, -2]], [2.6, 4, 3.2, 0.3]],
    ],
  },
  nextLevelWinterHair: { // slicked up into one high ponytail that arcs over and falls down the viewer's left; a few loose bangs
    slick: true,
    back: [
      [[[-9, -29], [-23, -31], [-33, -21], [-36, -4], [-33, 16], [-35, 34], [-43, 47]], [2.6, 4.4, 6, 6.6, 7, 5.4, 0.4]], [[[-10, -24], [-23, -22], [-29, -4], [-26, 20], [-25, 38], [-30, 54]], [4, 5, 6, 6, 5, 0.4]],
    ],
    front: [
      [[[2, -31], [13, -29], [21, -20], [24.4, -8], [24, 1]], [2.6, 5.6, 6, 4, 0.6]], [[[-2, -31], [-13, -29], [-21, -20], [-24.4, -8], [-24, 1]], [2.6, 5.6, 6, 4, 0.6]],
      [[[0, -26], [9, -24], [17, -16], [21, -7], [21.4, 0]], [2.6, 5, 4.8, 2.6, 0.4]], [[[0, -26], [-10, -22], [-17, -12], [-20, 0], [-20.4, 14]], [2.6, 5, 4.6, 2.8, 0.3]], [[[0, -26], [-6, -19], [-11, -11], [-13, -1]], [2.6, 4, 3, 0.3]],
    ],
  },
  nextLevelNingningHair: { // short and side-parted: one long sweep to the viewer's left, the other side behind the ear, a flick at the nape
    slick: true,
    back: [[[[-10, 8], [-17, 19], [-25, 27]], [8, 6, 0.4]], [[[8, 8], [15, 20], [22, 27]], [7, 5, 0.4]]],
    front: [
      [[[8, -29], [16, -28], [23.6, -18], [25.6, -7], [24, 2]], [3, 5.6, 6, 4, 0.5]], [[[7, -30], [-8, -31], [-21, -22], [-26.4, -6], [-24.6, 8], [-27, 18]], [3, 6, 7.4, 6.4, 4.6, 0.3]],
      [[[8, -27], [14, -22], [19, -14], [22, -5]], [3, 5, 4.4, 0.5]], [[[7, -28], [-5, -25], [-15, -16], [-20, -3], [-18, 10]], [3, 6, 6, 4.4, 0.3]], [[[7, -28], [0, -21], [-7, -13], [-13, -4]], [3, 5, 4, 0.3]],
    ],
  },
  savageKarinaHair: { // long and straight, one side tucked behind the ear, the other lying down the chest
    back: [[[[13, -2], [23, 14], [27, 34], [27, 57]], [9, 9, 8, 1.6]], [[[-14, 0], [-23, 16], [-27, 36], [-28, 57]], [9, 7.6, 6, 1.6]]],
    front: [
      [[[-1, -29], [12, -29.4], [23, -19], [26.4, -6], [25.6, 3]], [3, 6, 7, 5.6, 2]], [[[-1, -29], [-13, -29], [-23, -18], [-26, -1], [-24, 12], [-17.6, 25], [-13.6, 40]], [3, 6, 7, 6, 5, 4, 0.4]],
      [[[-1, -26], [9, -22.6], [17, -14], [21, -5], [22, 1]], [2.6, 5.2, 5.4, 3.4, 0.4]], [[[-1, -26], [-9, -22.6], [-17, -12], [-20.4, 2], [-18, 20]], [2.6, 5.2, 5.4, 4, 0.3]],
    ],
  },
  savageGiselleHair: { // deep side parting, a big sweep over the brow, very long, streaming to the viewer's right in points
    back: [[[[14, -2], [28, 12], [35, 28], [38, 46], [45, 57]], [9, 10, 9, 7, 0.4]], [[[8, 6], [22, 26], [27, 42], [33, 62]], [9, 10, 8, 1]], [[[-13, 0], [-21, 15], [-23, 28], [-29, 40]], [9, 8, 5.4, 0.4]]],
    front: [
      [[[-9, -29], [8, -31], [23, -20], [27, -2], [28, 14], [32, 28], [38, 42]], [3, 6.6, 7.6, 6.4, 5.8, 5, 0.3]], [[[-9, -28.6], [-18, -25], [-24.6, -14], [-25.6, 0], [-24, 12], [-26, 25]], [3, 5.6, 6, 5, 4, 0.3]],
      [[[-9, -27], [3, -23], [12, -15.4], [19, -5], [21.4, 8], [21, 22]], [3, 6.4, 7, 5.4, 3.6, 0.3]],
    ],
  },
  savageWinterHair: { // gathered up at the back: neat crown, wispy see-through fringe, thin loose strands past the ears
    slick: true,
    back: [[[[-6, 8], [-10, 20], [-14, 27]], [7, 4, 0.3]], [[[6, 8], [9, 20], [13, 25]], [7, 4, 0.3]]],
    front: [
      [[[2, -29], [14, -29], [23, -19], [25.4, -7], [23.6, 1]], [3, 6, 6.6, 4.4, 0.4]], [[[0, -29], [-13, -29.4], [-23, -19], [-25.4, -7], [-23.6, 1]], [3, 6, 6.6, 4.4, 0.4]],
      [[[2, -27], [12, -22], [18, -12], [20.4, -2], [21, 9]], [3, 5.6, 5, 3, 0.3]], [[[1, -27], [-10, -22], [-17, -12], [-20.4, -2], [-21, 9]], [3, 5.6, 5, 3, 0.3]],
      [[[2, -27], [-7, -20], [-13, -11], [-15, -1]], [3, 5.4, 4, 0.3]], [[[2, -27], [-1, -18], [-5, -9], [-6, 0]], [3, 4.8, 3.2, 0.3]], [[[2, -27], [9, -20], [13.6, -11], [14, -2]], [3, 5, 3.6, 0.3]],
      [[[21, -4], [20.6, 8], [18.6, 18], [20, 28]], [2, 1.8, 1.4, 0.4]], [[[-21, -4], [-20.6, 8], [-18.6, 17], [-20, 25]], [2, 1.8, 1.4, 0.4]],
    ],
  },
  savageNingningHair: { // half up: ear showing, a fringe swept to one side, long straight lengths in front of both shoulders
    back: [[[[14, 0], [24, 18], [28, 34], [33, 49]], [9, 9, 7, 0.4]], [[[-13, 0], [-24, 18], [-30, 33], [-36, 46]], [9, 9, 7, 0.4]]],
    front: [
      [[[4, -30], [15, -29], [23.6, -18], [25.6, -6], [25, 2]], [3, 6, 6.6, 5, 1.4]], [[[4, -30], [-10, -30], [-23, -20], [-27, -3], [-26.4, 14], [-28, 30], [-27, 45]], [3, 6.4, 7.4, 6, 5.4, 4.6, 0.3]],
      [[[23.4, 13], [23, 20], [20.6, 28]], [2, 3.4, 0.3]],
      [[[4, -28], [13, -22], [19, -12], [21.6, -3]], [3, 5.4, 4.6, 0.6]], [[[4, -28], [-5, -21], [-15, -11], [-20.6, 2], [-20, 19]], [3, 6.4, 6.4, 4.4, 0.3]],
    ],
  },
  girlsKarinaHair: { // slicked into a high ponytail falling to the viewer's right, two long strands framing the face
    slick: true,
    back: [
      [[[16, -14], [27, -16], [34, -3], [35, 14], [32, 32], [36, 50]], [4, 4.4, 5.4, 6, 5, 0.4]], [[[16, -17], [28, -24], [39, -18], [42, -2], [40, 17], [46, 33]], [3.4, 4.4, 6, 6, 5.2, 0.4]],
    ],
    front: [
      [[[4, -30], [14, -29.6], [22, -20], [25, -8], [24, 1]], [2.6, 5.6, 6, 4, 0.6]], [[[2, -30], [-10, -29.8], [-20.6, -20], [-24.4, -8], [-24, 1]], [2.6, 5.6, 6, 4, 0.6]],
      [[[3, -28], [11, -24], [17.4, -14], [20.4, -2], [19.8, 10], [21, 22]], [2.6, 4.4, 3.8, 2.4, 2, 0.3]], [[[1, -28], [-9, -24], [-17, -13], [-20.8, 0], [-21.6, 13], [-24, 27]], [2.6, 4.8, 4.6, 3.4, 2.8, 0.3]],
    ],
  },
  girlsGiselleHair: { // blunt full fringe; side locks taper into the long straight lengths, one outer line from temple to tip
    back: [
      [[[-18, -8], [-22.4, 10], [-25.6, 30], [-31.4, 49]], [10, 9, 7.8, 3]], [[[18, -8], [22.6, 10], [26.4, 30], [32, 50]], [10, 9, 8, 3]],
    ],
    front: [
      [[[0, -30], [13, -28.6], [23, -18], [25.4, -4], [26, 9], [28.6, 22], [31.6, 34]], [3, 6, 7, 5.6, 5, 3.6, 0.3]], [[[0, -30], [-13, -28.6], [-23, -18], [-25.4, -4], [-26, 9], [-28, 22], [-30, 34]], [3, 6, 7, 5.6, 5, 3.6, 0.3]],
      [[[1, -28], [11, -22], [16.6, -9.4]], [3, 6, 5]], [[[-1, -28], [-11, -22], [-16.6, -9.4]], [3, 6, 5]], [[[0, -28], [6, -20], [8.4, -9.4]], [3, 5.4, 4.6]], [[[0, -28], [-6, -20], [-8.4, -9.4]], [3, 5.4, 4.6]], [[[0, -28], [0, -20], [0, -9.4]], [3, 5, 4.8]],
    ],
  },
  girlsWinterHair: { // very long and straight, wispy see-through fringe, one side down the front, the other tucked behind the ear
    back: [
      [[[14, 0], [24, 16], [29, 34], [33, 58]], [9, 9, 8, 4]], [[[-14, 0], [-24, 14], [-29, 30], [-30, 58]], [9, 8, 5, 3]],
    ],
    front: [
      [[[1, -30], [13, -29], [23, -19], [26, -6], [27, 4], [31, 17]], [3, 6, 7, 5.4, 4, 0.3]], [[[-1, -30], [-13, -29], [-23, -18], [-26.6, 0], [-28, 20], [-29, 38], [-29, 60]], [3, 6, 7, 6, 5, 4.4, 4]],
      [[[1, -28], [12, -21], [18.4, -10], [20.6, 2]], [3, 5.6, 4.6, 0.3]], [[[-1, -28], [-11, -21], [-17.6, -10], [-20.6, 4], [-21, 20]], [3, 5.6, 5, 3.6, 0.3]], [[[-25, 12], [-27.6, 32], [-28.4, 60]], [0.55, 0.55]],
      [[[0, -28], [8, -20], [12, -11], [13.6, -3]], [3, 5, 4.2, 0.3]], [[[0, -28], [-8, -20], [-12, -11], [-14, 0]], [3, 5, 4.2, 0.3]], [[[0, -28], [3.6, -19], [5, -11], [5.6, -1.4]], [3, 5, 4.4, 0.3]], [[[0, -28], [-3, -19], [-4, -11], [-4, -4.4]], [3, 5, 4.4, 0.3]],
    ],
  },
  girlsNingningHair: { // side parted and pinned up, spiky ends fanning out of the clip, one thin loose strand
    slick: true,
    back: [
      [[[14, -4], [27, 0], [34, 6], [35, 14]], [6, 5, 3.6, 0.3]], [[[14, -12], [27, -17], [33, -24], [33, -32]], [6, 5.4, 3.8, 0.3]], [[[14, -8], [28, -11], [37, -16], [41, -25]], [6, 6, 4.4, 0.3]], [[[14, -6], [29, -5], [38, -5], [45, -11]], [6, 6, 4.2, 0.3]],
    ],
    front: [
      [[[9, -30], [17, -27], [23, -18], [25, -6], [24.6, 4]], [2.6, 5, 5.4, 4.2, 1.6]], [[[8, -30], [-5, -31], [-18, -24], [-24.4, -11], [-24.4, 2]], [2.6, 6, 7, 5, 0.6]],
      [[[8, -28], [-2, -24], [-13, -18], [-20, -8], [-22, 3]], [2.6, 5.6, 5.6, 3.6, 0.4]], [[[9, -28], [15, -21], [19.8, -12], [22, -3], [22.4, 4]], [2.6, 4.4, 3.8, 3, 0.4]],
      [[[9, -27], [15.6, -14], [19.6, 0], [19.6, 13], [17, 22]], [1.4, 1.5, 1.4, 1.3, 0.3]],
    ],
  },
  myWorldKarinaHair: { // long and airy, swept back under a headband, one side in front of the shoulder
    back: [[[[14, 0], [26, 18], [31, 34], [41, 46]], [9, 9, 7, 0.4]], [[[9, 6], [19, 28], [23, 44], [30, 58]], [9, 9, 6, 0.4]], [[[-13, 2], [-23, 22], [-26, 40], [-34, 53]], [9, 9, 7, 0.4]]],
    front: [
      [[[0, -29], [13, -29], [23, -18], [26, -2], [29, 13], [30, 26], [38, 36]], [3, 6, 7, 6, 5.4, 4.6, 0.3]], [[[0, -29], [-13, -29], [-23, -18], [-26, -2], [-28, 14], [-25, 30], [-30, 46]], [3, 6, 7, 6, 6, 5.4, 0.3]],
      [[[0, -27], [10, -24], [18, -13], [21, 1], [23, 14]], [2.6, 5, 5, 3.4, 0.3]], [[[0, -27], [-10, -24], [-18, -13], [-21, 1], [-19, 26]], [2.6, 5, 5, 4, 0.3]],
    ],
  },
  myWorldGiselleHair: { // very long and straight, centre parted; the length hangs behind the arms, tapered fronts to the chest
    back: [[[[13, 0], [22, 20], [26, 38], [28, 57]], [9, 9, 7.6, 3]], [[[-13, 0], [-22, 20], [-26, 38], [-28, 57]], [9, 9, 7.6, 3]]],
    front: [
      [[[1, -29], [13, -29], [23, -18], [26, -1], [25.6, 14], [25, 26], [22, 38]], [3, 6, 7, 6, 5.4, 4.2, 0.3]], [[[-1, -29], [-13, -29], [-23, -18], [-26, -1], [-25.6, 14], [-25, 26], [-22, 38]], [3, 6, 7, 6, 5.4, 4.2, 0.3]],
      [[[1, -26], [8, -23], [16, -12], [20, 2], [19.6, 22]], [2.6, 5, 5.4, 3.6, 0.3]], [[[-1, -26], [-8, -23], [-16, -12], [-20, 2], [-19.6, 22]], [2.6, 5, 5.4, 3.6, 0.3]],
    ],
  },
  myWorldWinterHair: { // sleek chin-length bob, side parting, blunt ends turned in
    back: [[[[14, 4], [21, 12], [20, 22]], [8, 7, 3]], [[[-14, 4], [-21, 12], [-20, 22]], [8, 7, 3]]],
    front: [
      [[[8, -29], [17, -28], [25, -16], [27.4, -2], [27, 9], [24, 18], [16, 24]], [3, 6, 7, 6.6, 6.2, 5, 0.3]], [[[7, -29], [-9, -30.4], [-22, -20], [-27.4, -4], [-27, 8], [-24, 18], [-15, 25]], [3, 6, 7.4, 6.6, 6.2, 5, 0.3]],
      [[[8, -28], [15, -20], [20, -9], [22, 3], [20, 15]], [3, 5.4, 5, 3.4, 0.3]], [[[7, -28], [-3, -23], [-13, -13], [-19.6, -1], [-20, 14]], [3, 6.4, 6.4, 4.4, 0.3]],
    ],
  },
  myWorldNingningHair: { // swept up into a loose bun, ears out, a thin tendril each side
    slick: true,
    back: [[[[-25.4, -28.6], [-24.4, -29.4], [-23.4, -29.6]], [8.8, 9, 8.8]], [[[-31, -26], [-29, -32], [-23, -33], [-20, -28], [-24, -26]], [0.6, 2.2, 2.4, 2, 0.6]], [[[-24, 4], [-26, 14], [-23, 23]], [3, 2, 0.4]], [[[24, 4], [26, 14], [23, 23]], [3, 2, 0.4]]],
    front: [
      ...both([[[[0, -30], [-12, -29.6], [-21, -20], [-24.4, -8], [-23.4, 2]], [2.6, 5.6, 6, 4, 0.6]]]),
      [[[2, -26], [11, -22], [18, -13], [21, -3], [21, 12]], [2.6, 5, 4.4, 2, 0.4]], [[[1, -26], [-9, -23], [-17, -14], [-21, -3], [-21, 12]], [2.6, 5, 4.4, 2, 0.4]],
      [[[1, -28], [-1, -20], [-5, -13], [-10, -7]], [2.2, 2.3, 1.8, 0.3]],
    ],
  },
  dramaKarinaHair: { // sleek shoulder-length lob, parted off centre, tucked behind the viewer-right ear, points turning in
    back: [[[[14, 0], [25, 12], [26, 24], [20, 37]], [8, 8, 6.4, 0.3]], [[[8, 8], [16, 24], [12, 36]], [8, 7, 0.3]], [[[-13, 2], [-22, 18], [-17, 36]], [8, 7, 0.3]]],
    front: [
      [[[3, -29], [14, -29.6], [23.4, -19], [25.4, -8], [26, 2]], [3, 6.2, 7, 6, 0.5]], [[[1, -29], [-12, -30], [-23, -19], [-27, -2], [-27, 13], [-25, 25], [-17, 36]], [3, 6.2, 7.2, 6.4, 6, 5, 0.3]],
      [[[3, -27], [11, -23], [18, -14], [22, -6], [23.4, 1]], [3, 5.6, 5.2, 3.4, 0.4]], [[[1, -27], [-9, -23], [-17, -12], [-20, 3], [-19, 17], [-13, 29]], [3, 5.6, 5.6, 4.2, 3.6, 0.3]],
      [[[2, -27], [-4, -18], [-12, -9], [-17, 3]], [2.6, 4.4, 3.4, 0.3]],
    ],
  },
  dramaGiselleHair: { // very long, windswept to the viewer's left, wispy see-through bangs
    back: [
      [[[-14, -4], [-28, 8], [-36, 18], [-44, 21]], [9, 9, 6, 0.4]], [[[-14, 2], [-26, 20], [-34, 34], [-45, 41]], [9, 9, 7, 0.4]], [[[-9, 8], [-19, 28], [-26, 44], [-35, 56]], [9, 9, 7, 0.4]], [[[14, 0], [23, 20], [24, 38], [23, 58]], [9, 9, 8, 3]],
    ],
    front: [
      [[[1, -29], [13, -29], [23, -18], [26, -1], [26, 16], [25, 32], [27, 48]], [3, 6, 7, 6, 5.4, 4.4, 0.3]], [[[-1, -29], [-13, -29], [-23, -18], [-27, -2], [-29, 11], [-35, 22], [-44, 29]], [3, 6, 7, 6.4, 5.6, 4.4, 0.3]],
      [[[1, -26], [10, -22], [17, -12], [20, 2], [20, 20]], [2.6, 5.2, 5.2, 3.8, 0.3]], [[[-1, -26], [-9, -22], [-17, -12], [-20, 2], [-24, 22]], [2.6, 5.2, 5.4, 4, 0.3]],
      [[[1, -27], [8, -19], [12, -10], [12, -1]], [2.4, 4.2, 2.8, 0.3]], [[[1, -27], [4, -18], [4.4, -10], [1.4, -3]], [2.2, 3, 2, 0.3]], [[[-1, -27], [-7, -19], [-10.6, -11], [-10.6, -4]], [2.2, 3.4, 2.2, 0.3]],
    ],
  },
  dramaWinterHair: { // straight and waist-length, clean centre curtain, a jaw-length layer flicking out
    back: [[[[-14, -2], [-22, 16], [-23, 34], [-20, 56]], [9, 9, 7, 0.4]], [[[14, -2], [23, 18], [26, 36], [30, 54]], [9, 9, 7, 0.4]]],
    front: [
      [[[1, -29.6], [12, -30], [22, -20], [26, -3], [26, 14], [26, 26], [30, 38]], [3, 6, 7, 6, 5, 4, 0.3]], [[[-1, -29.6], [-12, -30], [-22, -20], [-26, -3], [-26, 14], [-25, 30], [-28, 48]], [3, 6, 7, 6, 5.6, 4.6, 0.3]],
      [[[0, -26], [8, -23], [16, -13], [20, 0], [20.6, 12], [25, 21]], [2.6, 5, 5.4, 4, 3.4, 0.3]], [[[0, -26], [-8, -23], [-16, -13], [-20, 0], [-20, 14], [-17, 30]], [2.6, 5, 5.4, 4, 3.6, 0.3]],
    ],
  },
  dramaNingningHair: { // two sleek sheets falling in front of both shoulders, side-swept strands over the forehead
    back: [[[[-13, 0], [-18, 14], [-13, 28]], [9, 7, 1]], [[[13, 0], [18, 14], [13, 28]], [9, 7, 1]]],
    front: [
      [[[1, -29], [13, -29], [23, -18], [25.6, -2], [22.6, 12], [13.6, 25], [9.4, 37], [9, 53]], [3, 6, 7, 6, 5, 3.8, 3, 0.3]], [[[3, -29], [-12, -29.4], [-23, -18], [-25.6, -2], [-22.6, 12], [-13.6, 25], [-9.4, 37], [-9, 53]], [3, 6, 7, 6, 5, 3.8, 3, 0.3]],
      [[[4, -27], [11, -21], [17, -11], [20, 2], [18, 18]], [2.6, 5, 5, 3.6, 0.3]], [[[4, -27], [-7, -24], [-16, -14], [-20, 0], [-18, 18]], [2.6, 5.4, 5.4, 4, 0.3]],
      [[[5, -28], [-1, -18], [-9, -9], [-15, 0]], [2.6, 5, 3.8, 0.3]], [[[5, -28], [4, -17], [0, -8], [-5, -2]], [2.4, 3.6, 2.6, 0.3]],
    ],
  },
  armageddonKarinaHair: { // soft full fringe, thick layers to the chest with flicked ends
    back: [
      [[[14, 2], [27, 16], [29, 29], [39, 38]], [9, 9, 7, 0.4]], [[[8, 6], [19, 26], [22, 38], [31, 48]], [9, 9, 6, 0.4]], [[[-13, 2], [-24, 18], [-28, 31], [-38, 40]], [9, 8.6, 6.6, 0.4]],
    ],
    front: [
      [[[-13, -27.6], [0, -29.4], [13, -27.6]], [4, 4.6, 4]],
      [[[1, -28], [14, -28], [23.4, -18], [26, -3], [28, 9], [26, 20], [33, 32]], [3, 6.4, 7.4, 6.4, 6, 5, 0.3]], [[[-1, -28], [-14, -28], [-23.4, -18], [-26, -3], [-28, 10], [-25, 23], [-30, 32], [-24, 43]], [3, 6.4, 7.4, 6.4, 6.4, 5.6, 4.6, 0.3]],
      [[[-14, -11.4], [0, -11], [14, -11.4]], [8, 8, 8]], // the fringe itself; the clumps below only divide it
      [[[2, -27], [13, -22], [20, -10], [22, 4], [21, 20]], [2.6, 5.4, 5, 4, 0.3]], [[[-2, -27], [-13, -22], [-20, -10], [-22, 4], [-20, 24]], [2.6, 5.4, 5, 4, 0.3]],
      [[[2, -28], [12, -20], [16, -10], [18, 1]], [3, 6.4, 5.6, 1.4]], [[[-2, -28], [-12, -20], [-16, -10], [-18.6, 2]], [3, 6.4, 5.6, 1.4]], [[[1, -28], [-1, -17], [-4, -5]], [3, 7, 4.4]],
    ],
  },
  armageddonGiselleHair: { // straight cut fringe, two flat sheets of very long hair, the right one lifting away
    back: [
      [[[14, 0], [26, 20], [33, 34], [43, 45]], [9, 9, 7, 0.4]], [[[9, 7], [20, 28], [26, 43], [33, 58]], [9, 9, 7, 0.4]], [[[-15, 0], [-23, 22], [-28, 42], [-29, 60]], [9, 9, 7, 6]],
    ],
    front: [
      [[[-13, -27.6], [0, -29.4], [13, -27.6]], [4, 4.6, 4]],
      [[[0, -28], [13, -28.4], [23, -19], [26, -3], [26.4, 14], [30, 29], [38, 42]], [3, 6, 7, 6, 5.6, 4.8, 0.3]], [[[0, -28], [-13, -28.4], [-23, -19], [-26, -3], [-27, 15], [-30, 32], [-31, 58]], [3, 6, 7, 6, 6, 5.4, 4.6]],
      [[[-13, -10], [0, -9.6], [13, -10]], [8.6, 8.6, 8.6]], [[[0, -27], [-10, -21], [-15, -5]], [3, 6.6, 5]], [[[0, -27], [10, -21], [15, -5]], [3, 6.6, 5]], [[[0, -28], [0, -18], [0, -5]], [3, 6.6, 5.6]],
      [[[14, -20], [21, -9], [22.4, 4], [22, 20]], [2, 4, 3.6, 0.4]], [[[-14, -20], [-21, -9], [-22.6, 4], [-26, 30]], [2, 4, 3.8, 0.4]],
    ],
  },
  armageddonWinterHair: { // choppy collarbone bob spilling out of the hood, fringe swept across
    back: [[[[14, 4], [22, 18], [25, 31]], [8, 7, 0.4]], [[[-14, 4], [-22, 18], [-25, 31]], [8, 7, 0.4]]],
    front: [
      [[[4, -29], [15, -27], [22, -16], [23, -2], [21.6, 11], [21, 22], [26, 34]], [3, 6, 6.4, 5.6, 5, 4.4, 0.3]], [[[4, -29], [-10, -29], [-20, -18], [-23, -3], [-21.6, 11], [-21, 22], [-27, 34]], [3, 6, 6.4, 5.6, 5, 4.4, 0.3]],
      [[[5, -27], [14, -20], [19.4, -9], [20.6, 4], [18, 25]], [3, 5.4, 5, 4, 0.3]], [[[4, -27], [-10, -23], [-18, -12], [-21, 2], [-17.6, 26]], [3, 5.4, 5, 4, 0.3]],
      [[[6, -28], [-5, -21], [-13, -10], [-17.6, 5]], [3, 7, 6, 0.4]], [[[7, -28], [3, -17], [-2.6, -7], [-7, 3.4]], [3, 6.4, 5.4, 0.4]], [[[7, -28], [13, -19], [16, -9], [18, 0]], [3, 5, 4, 0.3]],
    ],
  },
  armageddonNingningHair: { // sleek side parting, everything falling over the viewer's left shoulder
    back: [
      [[[12, 0], [20, 16], [20, 32], [23, 48]], [9, 8, 6, 0.4]], [[[-14, 0], [-24, 20], [-27, 38], [-34, 56]], [9, 9, 8, 0.4]],
    ],
    front: [
      [[[6, -29], [15, -28], [23.6, -18], [26, -2], [24.6, 13], [23, 27]], [3, 5.6, 6.6, 5.6, 4.6, 0.3]], [[[6, -30], [-9, -30.6], [-22, -20], [-26.4, -2], [-26, 18], [-25, 36], [-31, 54]], [3, 6, 7.4, 6.6, 7, 6, 0.3]],
      [[[6, -26], [13, -21], [19, -11], [21, 2], [20, 14]], [2.6, 5, 4.8, 3.4, 0.3]], [[[6, -27], [-6, -23], [-16, -12], [-20, 3], [-18, 18], [-21, 34]], [2.6, 5.6, 5.8, 4.6, 4, 0.3]],
    ],
  },
  richManKarinaHair: { // choppy micro fringe high on the forehead, long straight layers in front of both shoulders
    back: [[[[14, 0], [23, 18], [26, 36], [30, 54]], [9, 9, 7, 0.4]], [[[-14, 0], [-23, 18], [-27, 36], [-32, 54]], [9, 9, 7, 0.4]]],
    front: [
      [[[3, -29], [14, -28], [23.4, -17], [26, 0], [26, 16], [30, 28], [36, 35]], [3, 6, 7, 6, 5.6, 4.4, 0.3]], [[[-3, -29], [-14, -28], [-23.4, -17], [-26, 0], [-25.4, 17], [-26, 32], [-31, 44]], [3, 6, 7, 6, 6, 5, 0.3]],
      [[[8, -27], [17, -18], [20.6, -6], [21, 8], [20, 24]], [3, 5.4, 4, 3.2, 0.3]], [[[-8, -27], [-17, -18], [-20.6, -6], [-21, 8], [-18, 28]], [3, 5.4, 4, 3.6, 0.3]],
      [[[-12, -18], [0, -17.6], [12, -18]], [6, 6, 6]], [[[4, -30], [10, -22], [11.6, -14]], [3, 5.4, 4.8]], [[[-3, -30], [-9, -22], [-10.4, -13]], [3, 5.6, 5]], [[[0, -30], [0.4, -22], [1, -14.6]], [3, 5.6, 5]],
    ],
  },
  richManGiselleHair: { // twisted up into short uneven spikes, ears showing, two thin wet braids in front and one fine loose strand
    slick: true, back: [[[[-23, 3], [-29, 7], [-32.6, 14], [-33.4, 22]], [0.6, 0.6, 0.6, 0.5]]],
    front: [
      [[[-9, -26], [-13, -30], [-19.4, -33.4]], [5, 4.4, 0.3]], [[[8, -26], [10, -31], [9, -37]], [5, 4.6, 0.3]], [[[0, -26], [-3, -32], [-9.6, -37.6]], [5.4, 5, 0.3]],
      ...both([[[[0, -28.6], [-12, -28], [-22, -19], [-25, -8], [-23.6, 1]], [3, 5.6, 6, 4.4, 0.6]], [[[-1, -29.6], [-9, -26], [-16, -19], [-21, -8]], [3, 5, 4.6, 0.5]], [[[0, -30], [-4, -26.6], [-8, -22], [-11, -18]], [3, 4, 3.4, 0.6]]]),
      [[[23, 0], [26, 7], [23.6, 14], [26.6, 21], [24, 28], [26.6, 35], [24, 44]], [3, 3.4, 2.6, 3.2, 2.4, 2.8, 0.3]], [[[-23, 0], [-26, 7], [-23.6, 14], [-26, 21], [-24, 27], [-26, 34]], [3, 3.2, 2.4, 3, 2.2, 0.3]],
    ],
  },
  richManWinterHair: { // side parting, the whole fringe swept across and flicking up past the ear, the other side long and straight
    back: [[[[-12, 0], [-22, 18], [-25, 34], [-31, 48]], [9, 9, 7, 0.4]], [[[14, 0], [23, 14], [25, 26], [33, 34]], [8, 7, 5, 0.4]]],
    front: [
      [[[-7, -29], [-17, -28], [-25, -17], [-27, -1], [-26, 14], [-27, 28], [-33, 40]], [3, 6, 6.6, 6, 6, 5, 0.3]], [[[-7, -28], [-14, -21], [-19, -10], [-20.6, 4], [-18, 26]], [3, 5, 4.6, 3.8, 0.3]],
      [[[14, -20], [23, -10], [25, 2], [30, 11], [38, 12]], [5, 6, 5, 3.6, 0.3]],
      [[[-8, -28], [2, -24], [13, -17], [23, -8], [33, -3], [42, -7]], [3, 5.6, 6, 5, 3.4, 0.3]], [[[-8, -29], [6, -31], [19, -25], [27, -14], [35, -10], [43, -15]], [3, 5.4, 7, 5.6, 3.6, 0.3]],
    ],
  },
  richManNingningHair: { // sleek black, side parting, one heavy side falling long in front, the other tucked behind the ear
    back: [[[[14, 0], [25, 18], [29, 36], [35, 54]], [9, 9, 7, 0.4]], [[[-12, 0], [-24, 20], [-30, 38], [-37, 53]], [9, 9.6, 8, 0.4]]],
    front: [
      [[[4, -29], [14, -29], [23.6, -19], [26.4, -8], [27.6, 1]], [3, 6, 6.6, 5, 0.6]], [[[4, -27], [12, -23], [19, -14], [22.4, -4]], [3, 5, 4.6, 0.5]],
      [[[3, -29], [-10, -30], [-23, -20], [-27, -2], [-27, 16], [-29, 32], [-35, 46]], [3, 6, 7.4, 6.6, 7, 6, 0.3]], [[[3, -28], [-6, -24], [-16, -14], [-20.4, 0], [-19.4, 16], [-20, 40]], [3, 6, 6, 4.4, 5, 0.3]],
    ],
  },
  lemonadeKarina: { // long loose waves: one side falls over the shoulder, the other lifts away in two big flicks
    back: [
      [[[14, -2], [27, 14], [28, 28], [37, 36], [46, 33]], [9, 9, 7.6, 5, 0.4]], [[[8, 6], [20, 26], [22, 42], [32, 53]], [9, 9, 7.4, 0.4]], [[[-14, -2], [-25, 14], [-26, 30], [-33, 42], [-41, 44]], [9, 9, 7.4, 5, 0.4]], [[[-8, 6], [-19, 28], [-20, 44], [-28, 55]], [9, 9, 7, 0.4]],
    ],
    front: [
      [[[2, -29], [14, -29.4], [24, -19], [26.8, -4], [26, 9], [32, 20], [42, 21]], [3, 6.2, 7.2, 6.4, 5.8, 4.8, 0.3]], [[[0, -29], [-13, -29.4], [-24, -19], [-27, -3], [-25.6, 10], [-29, 21], [-24, 33], [-28, 44]], [3, 6.4, 7.4, 6.4, 5.8, 5.4, 4.4, 0.3]],
      [[[1, -26], [10, -22], [17.4, -12], [20.4, 1], [20, 13], [25, 25]], [2.5, 5.2, 5.4, 3.8, 3.4, 0.3]], [[[1, -26], [-8, -23], [-17, -13], [-20.4, 0], [-19.4, 11], [-22, 24]], [2.5, 5.4, 5.6, 3.8, 3.2, 0.3]],
    ],
  },
  lemonadeGiselle: { // straight and heavy to the waist, side-swept see-through bangs, blunt ends
    back: [[[[13, 0], [21, 20], [25, 36], [31, 50]], [9, 9, 8, 0.4]], [[[-13, 0], [-21, 20], [-25, 36], [-33, 49]], [9, 9, 8, 0.4]]],
    front: [
      [[[5, -29], [15, -28], [24, -17], [26.4, 0], [25.6, 17], [26, 30], [29, 43]], [3, 6, 7, 6, 5.6, 4.6, 0.4]], [[[3, -29], [-12, -29.4], [-23.6, -18], [-26.4, 0], [-25.4, 16], [-26, 29], [-31, 40]], [3, 6.4, 7.2, 6, 5.6, 4.6, 0.4]],
      [[[5, -27], [14, -19], [19.4, -8], [20.8, 5], [20, 20]], [2.6, 5.4, 5, 3.6, 0.3]], [[[3, -27], [-9, -23], [-17.6, -12], [-20.8, 2], [-19, 23]], [2.6, 5.4, 5.4, 3.8, 0.3]],
      [[[4, -28], [-4, -20], [-11, -11], [-14.4, 0]], [2.8, 6, 4.8, 0.3]], [[[5, -28], [1, -18], [-4, -10], [-7, -3.4]], [2.6, 4.6, 3.2, 0.3]],
    ],
  },
  lemonadeWinter: { // blunt jaw-length bob: one side a smooth curtain, the other tucked behind the ear, two thin strands over the forehead
    back: [[[[13, 0], [19, 9], [22, 15], [25, 19]], [8, 8, 7, 3.4]], [[[-13, 0], [-20, 12], [-20, 23]], [8, 7, 3]]],
    front: [
      [[[0, -26], [-2.6, -18.4], [-4.6, -12.6], [-6.4, -7.4]], [2.4, 2.4, 2.1, 0.4]], [[[0, -26], [4.4, -19], [8, -13.6], [11, -9]], [2.4, 2.4, 2, 0.4]], // two wispy fringe strands, rooted under the part
      [[[0, -29], [13, -30], [24, -20], [27.6, -5], [28.4, 8], [32, 20]], [3, 6.4, 7.2, 6.2, 6.2, 3.4]], [[[-1, -29], [-14, -29.4], [-24.6, -19], [-27.6, -3], [-26.6, 11], [-24.6, 22]], [3, 6.4, 7.4, 6.8, 6.4, 3.2]],
      [[[0, -27], [9, -24], [17, -15.6], [21.6, -7], [23, 0]], [3, 5.6, 5.4, 3.6, 0.4]], [[[-1, -27], [-10, -21.6], [-17.6, -11], [-20.6, 3], [-19, 19]], [3, 5.4, 5.6, 4.6, 1.4]],
    ],
  },
  lemonadeNingning: { // very long and sleek, deep side parting, one big swoop over the forehead, the length blown to the viewer's right
    back: [
      [[[14, -4], [27, 8], [36, 22], [47, 32]], [9, 9.4, 7, 0.4]], [[[14, 2], [26, 20], [34, 36], [44, 49]], [9, 9, 7, 0.4]], [[[8, 8], [18, 28], [24, 44], [32, 58]], [9, 9, 6.4, 0.4]], [[[-13, 0], [-20, 18], [-20, 34], [-17, 50]], [9, 8.4, 6.4, 0.4]],
    ],
    front: [
      [[[8, -29], [17, -27.6], [25, -16], [27, -1], [29, 12], [37, 22], [46, 25]], [3, 5.8, 6.8, 6, 5.2, 4, 0.3]], [[[7, -29], [-9, -31], [-23, -20], [-27, -3], [-26, 13], [-22, 27], [-13, 39]], [3, 7, 7.6, 6.4, 5.6, 4.6, 0.3]],
      [[[8, -27], [16, -18], [20, -8], [21, 4], [22, 17]], [2.6, 5, 5, 3.4, 0.3]], [[[7, -28], [-3, -24], [-14, -15], [-20, -2], [-20.4, 9], [-16, 22]], [3, 6.6, 6.4, 4.6, 3.8, 0.3]],
    ],
  },
  kissNTellKarinaHair: { // sleek centre parting tucked behind both ears, straight curtain behind the shoulders, streaming right
    slick: true, back: [
      [[[10, 4], [20, 24], [25, 42], [30, 58]], [9, 9, 7, 0.4]], [[[15, -6], [26, 10], [32, 28], [43, 44]], [9, 9, 7, 0.4]], [[[-15, -6], [-23, 12], [-26, 32], [-29, 54]], [9, 8.6, 7, 0.4]], [[[17, 0], [25, 16], [30, 31], [36, 47]], [3, 4, 3.6, 0.3]], [[[-19, 4], [-24, 20], [-26, 34], [-28, 48]], [3, 3.6, 3.2, 0.3]],
    ],
    front: both([[[[0, -30], [-13, -29.6], [-23, -19], [-26.4, -7], [-25.6, 3]], [2.8, 6, 6.8, 4.8, 0.6]], [[[0, -26], [-8, -23.6], [-16.4, -15], [-21, -6], [-23.4, 1]], [2.6, 5, 5.2, 3.2, 0.4]]]),
  },
  kissNTellGiselleHair: { // deep side parting, one heavy wave draped past the eye and down over the chest
    back: [[[[14, 0], [27, 14], [26, 29], [35, 41], [33, 52]], [9, 8, 7.4, 6, 0.4]], [[[-14, 0], [-27, 14], [-26, 29], [-35, 41], [-33, 52]], [9, 8, 7.4, 6, 0.4]]],
    front: [
      [[[8, -29], [18, -27.6], [25.4, -17], [26, -4], [30, 8], [25, 19], [29, 30]], [3, 6, 7, 6, 5.6, 5, 0.3]], [[[6, -29], [-10, -30.6], [-23, -20], [-26.6, -4], [-31, 8], [-26, 19], [-30, 30]], [3, 6.4, 7.4, 6, 5.6, 5, 0.3]],
      [[[8, -27], [15, -20], [20, -9], [22.4, 2], [20.6, 14]], [2.6, 5, 5, 3.6, 0.3]], [[[6, -27], [-4, -24], [-14.6, -15], [-21.4, -4], [-22.4, 7], [-21, 17], [-12, 28], [-9, 36], [-13, 45]], [3, 6, 7, 4.8, 3.8, 4.2, 4.2, 3.6, 0.3]],
    ],
  },
  kissNTellWinterHair: { // one scalloped cloud of loose curls from temple to shoulder, curl ends at different heights, curly pieces on the forehead
    back: [
      [[[14, 4], [26, 14], [25, 25], [27, 34]], [9, 9, 8, 2.4]], [[[-14, 4], [-26, 14], [-25, 25], [-26, 35]], [9, 9, 8, 2.4]], [[[8, 8], [16, 22], [19, 33]], [8, 7, 2]], [[[-8, 8], [-16, 22], [-18, 31]], [8, 7, 2]],
    ],
    front: [
      [[[1, -29], [14, -29.4], [25, -20.6], [28.6, -9], [33, 0], [31.6, 9], [34, 18], [30, 26], [33, 31]], [3, 6.4, 7.4, 6.8, 6.4, 6.4, 6, 4.6, 1.6]], [[[-1, -29], [-15, -29.4], [-26, -20.6], [-29, -9], [-33.4, 0], [-32, 9], [-34.4, 18], [-31, 25], [-35, 28]], [3, 6.4, 7.4, 6.8, 6.4, 6.4, 6, 4.6, 1.6]],
      [[[24, 15], [31.4, 18], [33, 25], [28, 28], [26.6, 24]], [3.4, 4, 3.6, 3, 0.4]], [[[-24, 14], [-32, 17], [-34, 24], [-29, 27], [-27.4, 23]], [3.4, 4, 3.6, 3, 0.4]],
      [[[1, -27], [12, -23], [19, -14], [19.6, -5], [24.6, 3], [20.4, 12], [25, 20], [22, 28]], [3, 6, 5.6, 4.4, 4.4, 4.2, 4, 1]], [[[-1, -27], [-13, -23], [-20, -14], [-20, -5], [-25, 3], [-20.6, 12], [-26, 20], [-24, 31]], [3, 6, 5.6, 4.4, 4.4, 4.2, 4, 1]],
      [[[2, -28], [-5, -21], [-13, -17], [-14, -9], [-19, -4]], [3, 5, 4.6, 3.6, 0.4]], [[[0, -28], [5, -21], [6, -15], [11, -11]], [3, 4, 3, 0.4]],
    ],
  },
  kissNTellNingningHair: { // side parted: big rolling waves over one shoulder, the other side slim and tucked behind the ear
    back: [
      [[[14, 2], [25, 16], [24, 30], [31, 44]], [8, 8, 6.4, 0.4]], [[[-14, 0], [-27, 15], [-27, 32], [-35, 44], [-32, 55]], [9, 9, 8, 6, 0.4]], [[[-8, 6], [-17, 26], [-17, 42], [-24, 55]], [9, 8, 6, 0.4]],
    ],
    front: [
      [[[5, -29], [-9, -31], [-23, -22], [-28, -8], [-33.4, 5], [-29, 18], [-35.6, 31], [-31, 43], [-37, 52]], [3, 6.4, 7.6, 7, 6.6, 6.2, 5.6, 4.6, 0.3]], [[[5, -29], [16, -28.6], [25, -17], [27, -5], [26.4, 3]], [3, 6, 7, 5, 0.6]],
      [[[5, -27], [-7, -25], [-17, -15], [-20.6, -2], [-24, 9], [-20, 21], [-25, 34]], [3, 6, 6, 4.2, 4, 3.8, 0.3]], [[[5, -27], [13, -22], [19, -13], [22, -4], [22.6, 2]], [2.6, 5, 5, 3, 0.4]],
    ],
  },
};
const tubeTone = ({ nx, ny }) => { const l = -0.62 * nx - 0.78 * ny; return l > 0.5 ? LIGHT : l > -0.35 ? BASE : SHADE; };
const hairTone = (back) => ({ nx, ny, w }, u, v) => { // moulded planes with one glossy band at the crown and a faint one lower down
  const l = -0.7 * nx - 0.5 * ny, band = Math.abs(v - (-17.5 + (u / 26) ** 2 * 11)), low = Math.abs(v - 15 - Math.abs(u) * 0.1);
  if (back) return l > 0.3 ? BASE : SHADE;
  if (w > 2.4 && Math.abs(nx * 0.8 + ny * 0.6) < 0.62) { if (band < 1.4) return SHINE; if (band < 3) return LIGHT; }
  if (w > 3 && low < 1.9 - Math.abs(nx + 0.1) * 3.2) return LIGHT;
  return l > -0.5 ? BASE : SHADE;
};
const sway = (pts, s) => pts.map(([u, v]) => [u + (v > -4 ? s * ((v + 4) / 40) ** 1.2 : 0), v]);
// Hair below the jaw falls straight however the head is tilted: undo the tilt, easing in from ear height.
const hang = (pts, deg) => pts.map(([u, v]) => {
  const a = -deg * Math.PI / 180 * Math.max(0, Math.min(1, (v - 2) / 22)), y = v - 8;
  return [u * Math.cos(a) - y * Math.sin(a), 8 + u * Math.sin(a) + y * Math.cos(a)];
});
function drawHair(c, r, tf, s, layer, tilt) {
  const style = HAIR[r.hair.style], ramp = M[r.hair.color], back = layer === "back", tag = back ? "hairback" : "hair";
  if (back) c.part(tf, blob(CAP), ramp, () => DEEP, { tag });
  else c.part(tf, blob(SCALP), ramp, (_, u, v) => (v < -27 ? SHADE : BASE), { tag });
  for (const [p, w] of style[layer]) c.part(tf, tube(hang(sway(p, s), tilt), w), ramp, hairTone(back && !style.slick), { tag, edge: back ? INK : DEEP });
  const melt = (mat, on) => { // recolour finished hair near the roots or tips, keeping its shading
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (c.tagAt(x, y) !== tag) continue;
      const [u, v] = tf.inv(x + 0.5, y + 0.5), k = on(u, v), i = ramp.indexOf(c.px[y * W + x]);
      if (k > 0 && i >= 0) c.put(x, y, k >= 1 ? M[mat][i] : mix(ramp[i], M[mat][i], 0.5), tag, M[mat][INK]);
    }
  };
  if (r.hair.roots) melt(r.hair.roots, (u, v) => (-19 - v) / 6 - Math.abs(u) / 40);
  if (r.hair.tips) melt(r.hair.tips, (u, v) => (v - 22) / 9);
}

// ---------- Face ----------
const FACE = [[0, -26], [-14, -23], [-21, -12], [-22, 2], [-21, 11.6], [-15.4, 19], [-7, 22.6], [0, 23.2], [7, 22.6], [15.4, 19], [21, 11.6], [22, 2], [21, -12], [14, -23]];
// Eye space: x grows toward the outer corner. slant lifts that corner, lid lowers the top, tall and wide scale the opening.
function drawEye(c, r, tf, side, state, turn) {
  const e = { slant: 1.4, lid: 0, flick: 4, lashes: 1, ...r.eyes, wide: (r.eyes.wide || 1) * 1.03, tall: (r.eyes.tall || 1) * 1.13 }, far = side * turn < 0 ? 0.92 : 1;
  const lid = state === "half" ? 2.6 + e.lid : e.lid, cx = side * 10.8 + turn * 1.3, cy = 6.4;
  const to = ([x, y]) => [cx + side * x * e.wide * far, cy + y * e.tall - e.slant * (x / 7)];
  const skin = M[r.skin], lash = rgb("#0d0810"), stroke = (pts, w, col) => c.part(tf, tube(pts.map(to), w), skin, () => col, { edge: null, tag: "face" });
  if (state === "joy") { // squeezed shut in a smile: one arch, peak up
    stroke([[-6.6, 4.4], [-4, 1.2], [0.2, -0.4], [4.4, 0.8], [7, 4]], [0.7, 1.25, 1.45, 1.3, 0.7], lash);
    stroke([[6.4, 2.6], [7.4 + e.flick * 0.3, 1.2]], [0.7, 0.4], lash);
    return;
  }
  if (state === "shut" || state === "sleep") {
    const d = state === "sleep" ? 1 : 0;
    stroke([[-6.4, 2.6 - e.slant * 0.9], [-3, 4.8 + d - e.slant * 0.4], [1.6, 5.6 + d], [5.6, 4.4 + d * 0.5 + e.slant * 0.4], [7.6 + e.flick * 0.35, 2.4 + d]], [0.5, 1, 1.35, 1.5, 0.4], lash);
    stroke([[5, 4.8 + d], [6.6, 7 + d]], [0.7, 0.4], lash);
    stroke([[-4, 0.4], [0, 0.6], [5, 0.8]], [0.5, 0.6, 0.5], skin[SHADE]);
    return;
  }
  const top = [[-7, 3.2], [-4.4, -1.2 + lid], [0, -3.9 + lid], [4.4, -3.2 + lid * 0.8], [7.2, 0 + lid * 0.3]];
  const low = [[5, 3.9], [1, 5.5], [-3.8, 5.2]];
  const open = blob([...top, ...low].map(to));
  c.part(tf, open, skin, (_, u, v) => (v < to([0, -1.6 + lid])[1] ? rgb("#cdc6cc") : rgb("#fbf9f8")), { edge: null, tag: "eye" });
  const iris = rgb(r.eye), [ix, iy] = to([0.2, 0]);
  const tones = [mix(iris, [6, 6, 10], 0.82), mix(iris, [6, 6, 10], 0.5), iris, mix(iris, [215, 250, 245], 0.45)];
  c.part(tf, (u, v) => ell(ix, iy, 5, 5.7)(u, v) && open(u, v), skin, (_, u, v) => {
    const d = Math.hypot((u - ix) / 5, (v - iy) / 5.7), y = (v - iy) / 6;
    if (Math.hypot((u - ix) / 2, (v - iy) / 2.7) < 1) return tones[0];
    return d > 0.82 ? tones[0] : y < -0.25 ? tones[1] : y > 0.38 ? tones[3] : tones[2];
  }, { edge: null, tag: "eye" });
  // tinted lid, crease, lash line with a flick; the lower lid is only a soft line at the outer corner
  stroke([[-4.4, -3.4 + lid], [0, -6.2 + lid], [5, -5.6 + lid]], [0.8, 1.4, 1.2], mix(skin[SHADE], skin[BASE], 0.3));
  stroke([[-4, -4.8 + lid], [0, -7.6 + lid], [5.6, -7 + lid]], [0.4, 0.55, 0.5], mix(skin[DEEP], skin[SHADE], 0.4));
  stroke([[-7.2, 3.4], [-4.6, -1.6 + lid], [0, -4.4 + lid], [4.6, -3.6 + lid * 0.8], [7.4, -0.8 + lid * 0.3], [7.4 + e.flick, -3.4]], [0.4, 0.8, 1.2, 1.5, 1.4, 0.4], lash);
  if (e.lashes > 1) stroke([[4, -4 + lid], [6.4, -7 + lid]], [0.8, 0.4], lash);
  stroke([[7.2, 0.8], [5.2, 4.3], [2.4, 5.7]], [0.55, 0.5, 0.35], mix(lash, skin[DEEP], 0.75));
  c.stamp(tf, ix - 1.7, iy - 1.8 + lid * 0.6, [".HH", "HHH", "HH."], { H: [255, 255, 255] }, "eye");
  c.stamp(tf, ix + 2, iy + 2.8, ["HH"], { H: mix(tones[3], [255, 255, 255], 0.6) }, "eye");
}
// L upper lip, l lower lip, D dark line, G gloss, w teeth, M mouth, T tongue
const MOUTHS = { // four or five pixels wide, like the figurines
  karinaW:   [".LLL.", "LLwLL", "LMMML", ".lll."],
  giselleW:  ["...L.", ".LLLL", "LwwwL", ".lll."],
  winterW:   [".LLL.", "LwwwL", ".MMM.", ".lll."],
  ningningW: [".LLLL", "DDDDD", ".lll."],
  karinaD:   ["..L..", ".LLL.", "LDDDL", ".lll."],
  giselleD:  ["..LL.", "DDDDD", ".lll."],
  winterD:   [".LLL.", "LMMML", ".lll."],
  ningningD: [".LLL.", "DDDDD", "..l.."],
  smirk: ["....D", ".LLLD", "DDDD.", ".lll."],
  soft: ["D...D", ".DDD.", ".lll."], // the idle smile: corners up
  oh:   [".LLL.", "LMMML", "LMMML", ".LTL.", "..l.."],
  ah:   [".LLLLL.", "LwwwwwL", "LMMMMML", ".LMTML.", "..LLL.."],
  doze: [".LLL.", "..l.."],
  beam: ["D.....D", ".DDDDD.", "..lll.."], // thanks: a wide closed smile
  glee: ["DwwwwwD", ".DMMMD.", "..DTD..", "...l..."], // thanks: laughing, top teeth showing
};
function drawFace(c, r, tf, f) {
  const skin = M[r.skin], turn = r.turn || 0, tag = "skin";
  if (HAIR[r.hair.style].slick) for (const s of [-1, 1]) c.part(tf, ell(s * 21.6, 5, 3.4, 5.2), skin, (_, u) => (Math.abs(u) > 21.6 ? BASE : SHADE), { tag });
  c.part(tf, blob(FACE), skin, (_, u, v) => {
    const edge = (u - 1) / 21 + Math.max(0, v - 6) / 32;
    return edge > 0.92 || v > 20.4 ? SHADE : u < -3 && u > -12 && v < -8 ? LIGHT : BASE;
  }, { tag });
  const blush = rgb(r.blush), glow = f.glow || 0, flush = Math.min(0.95, (r.flush ?? 0.4) + glow * 0.4); // glow: a frame's extra blush, wider and stronger
  for (const s of [-1, 1]) c.part(tf, ell(s * 13.6 + turn, 13.4, 4.6 + glow, 2.2 + glow * 0.6), skin, (_, u, v) => (Math.abs(v - 13.4) < 1.2 + glow * 0.4 && Math.abs(u - s * 13.6 - turn) < 3.4 + glow ? mix(skin[BASE], blush, flush) : mix(skin[BASE], blush, flush * 0.5)), { edge: null, tag });
  const states = f.eyes === "wink" ? ["open", "shut"] : [f.eyes, f.eyes];
  drawEye(c, r, tf, -1, states[0], turn); drawEye(c, r, tf, 1, states[1], turn);
  const b = { rise: 1.4, arch: 1.4, inner: 0, w: 1, ...r.brows }; if (f.eyes === "sleep") Object.assign(b, { rise: b.rise * 0.3, inner: 0.6 });
  const up = f.brow || 0, ease = f.ease || [0, 0, 0], col = rgb(r.brow || "#241a1c");
  for (const s of [-1, 1]) // brows: a low inner end reads fierce, a high one reads soft
    c.part(tf, tube([[4.6, -3.8 - b.inner - ease[0]], [11.6, -3.8 - b.inner - b.rise * 0.6 - b.arch - ease[1]], [18.4, -3.8 - b.inner - b.rise - ease[2]]].map(([x, y]) => [s * x + turn * 1.3, y - up]), [0.75 * b.w, 0.85 * b.w, 0.4]), skin, () => col, { edge: null, tag: "face", clip: ["skin"] });
  const nx = turn * 2.4;
  c.stamp(tf, nx, 12.6, ["nn"], { n: mix(skin[SHADE], rgb(r.blush), 0.3) }, "face");
  const lip = rgb(r.lip), key = { L: lip, l: mix(lip, skin[BASE], 0.5), D: mix(lip, [40, 12, 20], 0.45), G: mix(lip, [255, 240, 235], 0.8), M: rgb("#4a0d1e"), T: rgb("#e8646f"), w: rgb("#fffdf8") };
  c.stamp(tf, turn * 1.7, 17.6, MOUTHS[f.mouth || r.mouth], key, "face");
  if (r.mole) c.stamp(tf, turn * 1.7 + r.mole[0], r.mole[1], ["m"], { m: rgb("#4a2028") }, "face");
}

// ---------- Body, arms, clothes ----------
const TORSO = [[-4.4, -6], [-4.6, 0], [-9, 2], [-14, 4.4], [-13, 10], [-11.4, 15], [-10.4, 21], [-12, 27], [-14, 40], [14, 40], [12, 27], [10.4, 21], [11.4, 15], [13, 10], [14, 4.4], [9, 2], [4.6, 0], [4.4, -6]];
const torsoTone = (_, u, v) => { const k = u / 13 + (v > 16 ? 0.12 : 0) + (v > 13 && v < 16 ? 0.2 : 0); return k > 0.5 ? SHADE : k < -0.55 ? LIGHT : BASE; };
// Poses for the viewer-left arm in body space: shoulder is fixed, then elbow and wrist. "behind" draws before the hair.
const POSES = {
  down:     { p: [[-16.6, 15], [-17.4, 32]] },
  behind:   { p: [[-32, -9], [-25, -30]], layer: "behind" }, // arm up, hand behind the head
  lapL:     { p: [[-16.6, 17], [-5.4, 26.4]], hand: "fist" }, // asleep: elbows soft, hands together low in front
  lapR:     { p: [[-16.6, 17.4], [-3.4, 27.4]], hand: "fist" },
  thanksL:  { p: [[-14.6, 18], [-4.4, 12]], hand: "fist", full: 1, layer: "front" }, // given a gift: elbows in, both hands together at the chest
  thanksR:  { p: [[-14.6, 18], [-3.6, 11.2]], hand: "fist", full: 1, layer: "front" },
  close:    { p: [[-14.2, 15.4], [-14.6, 25.4]], hand: "fist" }, // hanging right beside the body
  closeHip: { p: [[-15.4, 15.6], [-12.4, 25]], hand: "fist" },   // same, forearm turned in so the hand rests on the hip
  loose:    { p: [[-18.6, 14.6], [-20.4, 25]], hand: "fist" }, // relaxed, held clear of the body so the hand shows
  hip:      { p: [[-26, 15], [-16, 26]], hand: "fist" },
  swing:    { p: [[-18, 15], [-23, 23]], hand: "fist" },    // Karina: arm out from the side
  waist:    { p: [[-23, 19], [-12, 23]], hand: "fist" },    // hand resting on the waist
  raise:    { p: [[-23, 1], [-35, -8]], hand: "splay" },    // Giselle: arm flung up and out
  belly:    { p: [[-18, 20], [-7, 24]], hand: "fist" },
  nape:     { p: [[-31, -8], [-13, -2]], layer: "behind" }, // Winter: hand behind the neck
  away:     { p: [[-17, 19], [-22, 36]] },
  holdTail: { p: [[-26, 11], [-31, 2]], hand: "fist" },     // Ningning: gripping the ponytail
  holdHair: { p: [[-24, 28], [-20, 17]], hand: "fist" },
  cross:    { p: [[-19, 20], [-5, 27]], hand: "fist" },
  foldLow:  { p: [[-20, 20], [-3, 28]], hand: "fist" },
  foldHigh: { p: [[-20, 18], [-2, 22]], hand: "fist" },
  mic:      { p: [[-24, 20], [-15, 13]], hand: "grip", mic: true },
  blackMambaLoose: { p: [[-18.6, 14.6], [-20.4, 25]], hand: "fist" }, // loose and hip again, but in front of long hair, so the arm stays whole on its way to cheer
  blackMambaHip:   { p: [[-26, 15], [-16, 26]], hand: "fist" },
  blackMambaPoint: { p: [[-23, 13], [-32, 3]], hand: "blackMambaPoint" }, // Karina: one finger up beside the head
  blackMambaOpen:  { p: [[-24, 11.6], [-34, 1]], hand: "blackMambaOpen" }, // Winter: arm out to the side, open hand
  blackMambaChin:  { p: [[-20, 19.4], [-5, 3]], hand: "fist" }, // Ningning: fingertips under the chin
  nextLevelChin:   { p: [[-22, 17], [-11, 0]], hand: "fist" },     // Karina: hand held up under the chin
  nextLevelProp:   { p: [[-21, 20], [-19, -2]], hand: "fist" },   // Winter: cheek resting on the hand
  nextLevelCall:   { p: [[-27.6, 16.4], [-22.8, -8]], hand: "fist" },   // Ningning: hand up beside the ear
  savageChin:  { p: [[-20, 17], [-6.4, 5.6]], hand: "fist" },     // Savage Winter: both hands drawn up under the chin
  savageCheek: { p: [[-21, 16], [-9.4, 1.6]], hand: "fist" },    // Savage Ningning: hand to the side of the chin
  savageClaw:  { p: [[-24.6, 13], [-31, 4]], hand: "splay" },   // Savage Giselle: open hand up beside the face
  girlsLips: { p: [[-22, 14], [-12, 1]], hand: "fist" },      // Girls Giselle: fingers at the chin
  girlsUnder: { p: [[-20, 18], [-5, 22]], hand: "fist" },     // Girls Giselle: the arm folded beneath
  girlsWave: { p: [[-23, 5.4], [-28.6, -6.4]], hand: "splay" },     // Girls Karina: open hand up beside the face
  girlsRest: { p: [[-23.4, 15], [-13.2, 25]], hand: "girlsFist", layer: "side" }, // Girls Ningning: gloved fist resting on the skirt
  girlsHip: { p: [[-24, 15], [-15.4, 26]], hand: "fist", layer: "side" }, // hand on the hip, elbow kept in
  girlsLock: { p: [[-21, 18.6], [-27.4, 9]], hand: "fist" },   // Girls Winter: taking hold of the long front lock
  girlsBack: { p: [[-19, 15.4], [-11, 27]], layer: "down" },    // Girls Ningning: hand behind the back
  myWorldGlasses: { p: [[-26.6, 14], [-23.6, -4]], hand: "myWorldPoint" }, // Giselle: fingertips on the frame of her glasses
  myWorldPalm:    { p: [[-24, 15], [-31, 3]], hand: "splay" },         // Winter: hand turned up beside her face
  myWorldLapel:   { p: [[-23.6, 19.6], [-12.2, 18]], hand: "fist" },        // Ningning: holding the open jacket by its front edge
  dramaFan:   { p: [[-25, 14], [-32, 3]], hand: "splay" },        // open hand held up beside the face
  dramaJacket: { p: [[-20.6, 14.6], [-21, 25.4]], hand: "fist" }, // hanging loose with room for a big sleeve
  dramaOpen:  { p: [[-25, 13], [-34, 21]], hand: "fist" },        // arm drawn out, opening the jacket
  dramaChin:  { p: [[-20, 18], [-9, 3.4]], hand: "fist" },          // hand up under the chin
  armageddonHood:  { p: [[-34, 0], [-31.4, -21]], hand: "fist" }, // Winter: hand up on the edge of the hood
  armageddonLapel: { p: [[-22, 18], [-10, 11]], hand: "fist" },   // Karina: pulling the jacket closed
  richManSpecs:  { p: [[-25, 9], [-24, -5]], hand: "fist" },  // Giselle: fingers at the rim of her glasses
  richManLip:    { p: [[-21, 15], [-11, 1]], hand: "fist" },  // Winter: hand up by the corner of the mouth
  richManJaw:    { p: [[-21, 16], [-13, 0]], hand: "fist" },  // Ningning: chin resting on her hand
  lemonadePocket: { p: [[-21, 16.6], [-10.6, 26]], hand: "fist" },  // Karina: hand resting on the front of the shorts, coat pushed back
  lemonadeLift:   { p: [[-27, 0], [-37, -12.4]], hand: "fist" },      // Winter: arm thrown up, holding the lemon
  lemonadeAimL:   { p: [[-20, 17.4], [-7.6, 14]], hand: "fist" },     // Ningning: both hands on the hose nozzle, pointed at the viewer
  lemonadeAimR:   { p: [[-20, 17.4], [-7.6, 15]], hand: "fist" },
  lemonadeTie:    { p: [[-20, 18], [-3, 12.6]], hand: "fist" },       // Giselle: tugging the tie
  kissNTellInHair: { p: [[-29.6, -4], [-28.4, -19.4]], hand: "fist" }, // Winter: hand pushed into the curls, over the hair
  kissNTellRaise:  { p: [[-28, -1.6], [-31.4, -16]], hand: "fist" },  // Winter: elbow up, forearm rising to a fist beside the head
  kissNTellThrow:  { p: [[-25, 13], [-34, 1.4]], hand: "kissNTellMitt" },  // Ningning: open palm throwing a kiss toward the heart
};
// Idle only (see IDLE and drawArm). soft: the arm ends in a mitten that continues the forearm. full: the v1 arm and ball hand, thicker and barely tapered.
Object.assign(POSES, {
  idleHang:  { p: [[-14.8, 15.4], [-15, 24.4]], hand: "fist", soft: 1 },  // straight down beside the body
  idleTuck:  { p: [[-15.6, 15.6], [-13.2, 24.2]], hand: "fist", soft: 1 }, // same, forearm turned in so the hand rests on the hip
  idleFront: { p: [[-14.8, 15.4], [-15, 24.4]], hand: "fist", soft: 1, layer: "front" }, // idleHang in front of long hair
  idleFull:  { p: [[-14.3, 15], [-14.1, 24.2]], hand: "fist", full: 1 },  // straight down the side, no gap to the torso
});
// Arm builds, shoulder to wrist, then the ball hand: [radii, hand rx, hand ry, hand reach past the wrist]. MITTEN is the soft arm's radii; its hand is part of the arm.
const ARM = { thin: [[3.6, 3.3, 3, 2.8, 2.3], 3.4, 3.2, 2], full: [[3.6, 3.5, 3.4, 3.3, 3.1], 3.3, 3.1, 1.2] }, MITTEN = [3.3, 3, 2.8, 2.8, 2.6];
const HANDS = { // finger strokes relative to the wrist direction: [angle, length]. Most hands are plain mitts.
  fist: [], grip: [], splay: [[-60, 6], [-12, 8], [22, 7.6]],
  blackMambaPoint: [[48, 8]], blackMambaOpen: [[-30, 6.4], [6, 7.6], [42, 7]],
  girlsFist: [[-28, 2.2], [0, 2.4], [28, 2.2]], // a round fist, slightly fuller at the knuckles
  myWorldPoint: [[-6, 6.6], [24, 6]],
  kissNTellMitt: [[-22, 6.4], [4, 6.8], [66, 4.4]], // open mitten: one broad finger block and a thumb
};
const SHOULDER = [-11.6, 6.6];
const SIDE = ["lapL", "lapR", "close", "closeHip", "loose", "hip", "swing", "away", "dramaJacket", "dramaOpen", "lemonadePocket", "lemonadeLift", "lemonadeAimL", "lemonadeAimR", "idleHang", "idleTuck", "idleFull"]; // drawn over the torso, under the hair
// A pose name becomes an arm: joints, hand, clothes and where it sits in the paint order.
function armOf(r, side, name, dy) {
  const pose = POSES[name], slot = pose.layer || (name === "down" ? "down" : SIDE.includes(name) ? "side" : "front"), d = { down: 0, side: dy / 2 }[slot] ?? dy;
  const a = { ...r.arms, ...(side < 0 ? r.armL : r.armR) }, soft = pose.soft || 0;
  const room = soft && a.sleeve ? Math.max(0, (a.puff ?? 0.8) - 0.8) : 0; // a padded sleeve hangs that much further out
  return { name, slot, soft, full: pose.full || 0, hand: pose.hand, mic: pose.mic && [0, 0], a, p: pose.p.map(([x, y], i) => [x - room, y + (i ? d : d / 2)]) };
}
function drawArm(c, r, tf, side, pose) {
  const S = side < 0 ? (p) => p : flip, a = pose.a, skin = M[r.skin], tag = "arm", opt = { tag };
  const pts = S([SHOULDER, ...pose.p]), [e, w] = [pts[1], pts[2]];
  const line = [pts[0], [(pts[0][0] + e[0]) / 2, (pts[0][1] + e[1]) / 2], e, [(e[0] + w[0]) / 2, (e[1] + w[1]) / 2], w];
  const soft = pose.soft || 0, [stick, hrx, hry, reach] = lerp(ARM.thin, ARM.full, pose.full || 0), radii = lerp(stick, MITTEN, soft);
  const grow = stick.map((v, i) => v - ARM.thin[0][i]); // sleeves and bands widen with a full arm
  if (soft > 0.5) drawSoftArm(c, tf, side, line, radii, skin, a.glove && M[a.glove]);
  else c.part(tf, tube(line, radii), skin, tubeTone, opt);
  if (soft <= 0.5 && pose.hand) {
    const ang = Math.atan2(w[1] - e[1], w[0] - e[0]), hx = w[0] + Math.cos(ang) * reach, hy = w[1] + Math.sin(ang) * reach, mat = a.glove ? M[a.glove] : skin;
    const parts = [ell(hx, hy, hrx, hry), ...HANDS[pose.hand].map(([d, len]) => { const q = ang + d * side * -Math.PI / 180; return tube([[hx, hy], [hx + Math.cos(q) * len, hy + Math.sin(q) * len]], [1.9, 1.6]); })];
    c.part(tf, (x, y) => parts.some((g) => g(x, y)), mat, (_, x, y) => (x - hx + y - hy < -1.6 ? LIGHT : x - hx + y - hy > 2.6 ? SHADE : BASE), opt);
  }
  if (a.sleeve) {
    const from = a.from || 0, to = a.to ?? 0.9, puff = a.puff ?? 0.8, sl = tube(line, [3.8, 3.5, 3.3, 3.1, 2.7].map((v, i) => v + grow[i] + puff));
    const inside = (x, y) => { const q = sl(x, y); return q && q.t >= from && q.t <= to ? q : null; };
    c.part(tf, inside, M[a.sleeve], (q) => {
      const l = -0.3 * q.nx - 0.95 * q.ny, fold = Math.sin(q.t * 12);
      if (a.shiny) return l > 0.15 && l < 0.6 && fold > 0.55 ? SHINE : l > 0.25 ? LIGHT : l < -0.45 ? SHADE : BASE;
      return l > 0.45 ? LIGHT : l < -0.35 ? SHADE : BASE;
    }, { tag, edge: a.edge ?? DEEP });
  }
  // a band hugs a soft arm; on the others it stands proud
  const wrap = tube(line, lerp([4.4, 4.1, 3.9, 3.7, 3.4].map((v, i) => v + grow[i]), radii.map((v) => v + 0.4 + (a.sleeve ? (a.puff ?? 0.8) + 0.3 : 0)), soft));
  for (const [t, mat, thick = 0.05] of a.bands || []) c.part(tf, (x, y) => { const q = wrap(x, y); return q && Math.abs(q.t - t) <= thick ? q : null; }, M[mat], (q) => (q.nx * side < -0.3 ? SHADE : q.nx * side < 0.2 ? SHINE : LIGHT), soft > 0.5 ? { ...opt, clip: ["arm"] } : opt);
  if (pose.mic) {
    const [mx, my] = pose.mic, m = S([[-17 + mx, 19 + my], [-8.6 + mx, 6.4 + my]]);
    c.part(tf, tube(m, [1.6, 2]), M.leather, tubeTone, { tag: "mic", edge: INK });
    c.part(tf, ell(m[1][0], m[1][1] - 1, 4.3), M.steel, (_, x, y) => { const d = x - m[1][0] + y - m[1][1]; return d < -2.8 ? SHINE : (Math.floor(x) + Math.floor(y)) % 2 ? (d > 2 ? SHADE : LIGHT) : d > 2 ? DEEP : BASE; }, { tag: "mic", edge: INK });
    const [hx, hy] = S([[-14 + mx, 14.4 + my]])[0]; // fingers wrap round the handle
    c.part(tf, ell(hx, hy, 3.6, 3), a.glove ? M[a.glove] : skin, (_, x) => (x - hx < -1 ? LIGHT : BASE), opt);
  }
}
// Arm and hand as one shape, so there is no ball on the end of a stick. No outline where the shoulder meets the torso.
function drawSoftArm(c, tf, side, line, radii, skin, glove) {
  const arm = tube(line, radii), [e, w] = [line[2], line[4]], len = Math.hypot(w[0] - e[0], w[1] - e[1]), dx = (w[0] - e[0]) / len, dy = (w[1] - e[1]) / len;
  const along = (k) => [w[0] + dx * k, w[1] + dy * k], hand = tube([along(-0.4), along(1.4), along(2.6)], [2.7, 3, 2.3]);
  const under = c.px.slice(), was = c.tag.slice();
  c.part(tf, glove ? arm : (x, y) => arm(x, y) || hand(x, y), skin, (q, u, v) => (q.nx === undefined ? BASE : tubeTone(q, u, v)), { tag: "arm" });
  if (glove) c.part(tf, hand, glove, tubeTone, { tag: "arm" });
  else { // one dark pixel on the body side splits a thumb from the mitten
    const inward = (-dy * side < 0 ? 1 : -1), [tx, ty] = tf.fwd(w[0] + dx * 1.2 - dy * inward * 1.1, w[1] + dy * 1.2 + dx * inward * 1.1).map(Math.floor);
    if (c.tagAt(tx, ty) === "arm") c.put(tx, ty, skin[DEEP], "arm", skin[INK]);
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { // the shoulder flows into the bare torso
    const i = y * W + x, [u, v] = tf.inv(x + 0.5, y + 0.5), q = arm(u, v);
    if (q && q.t < 0.2 && was[i] === "body" && skin.slice(SHADE - 1).includes(under[i]) && c.px[i] === skin[DEEP]) c.px[i] = under[i];
  }
}
// Clothes are data: each entry is a primitive clipped to the torso or laid over it.
const WEAR = {
  panel: (c, tf, m, { pts, sharp: hard, tone, free }) => {
    c.part(tf, hard ? inPoly(pts) : blob(pts), m, (q, u, v) => tone ?? torsoTone(q, u, v), { clip: free ? undefined : ["body", "cloth"], tag: "cloth" });
  },
  line: (c, tf, m, { pts, w = 0.8, tone = LIGHT }) => c.part(tf, tube(pts, [w, w]), m, () => tone, { edge: null, tag: "cloth" }),
  chain: (c, tf, m, { pts, w = 1.6 }) => c.part(tf, tube(pts, [w, w]), m, (_, u) => (Math.floor(u) % 3 ? LIGHT : SHADE), { edge: null, tag: "cloth" }),
  // puffs that merge into one soft mass, outlined in their own shade colour
  fluff: (c, tf, m, { at }) => c.part(tf, (x, y) => at.some(([u, v, q]) => Math.hypot(x - u, y - v) < q), m, (_, x, y) => {
    let top = -9; // light each puff from above, keep only the frontmost one's shading
    for (const [u, v, q] of at) if (Math.hypot(x - u, y - v) < q) top = (-0.45 * (x - u) - 0.9 * (y - v)) / q;
    return top > 0.3 ? LIGHT : top > -0.6 ? BASE : SHADE;
  }, { tag: "cloth", edge: SHADE }),
  // sequin glints: single bright pixels, placed only where cloth is already painted
  blackMambaGlint: (c, tf, m, { at }) => { for (const [u, v] of at) { const [x, y] = tf.fwd(u, v).map(Math.floor); if (c.tagAt(x, y) === "cloth") c.put(x, y, m[SHINE], "cloth"); } },
  // ball sleeve over the upper arm; an arm painted later (mic, cheer) passes in front of it and its own sleeve blends in
  nextLevelPuff: (c, tf, m, { at, q }) => c.part(tf, ell(at[0], at[1], q), m, (_, x, y) => { const l = (-0.35 * (x - at[0]) - 0.95 * (y - at[1])) / q; return l > 0.5 ? LIGHT : l > -0.4 ? BASE : SHADE; }, { tag: "cloth" }),
  // crossed lacing, hand-set so the lattice stays even at any body angle
  nextLevelLace: (c, tf, m, { at }) => c.stamp(tf, at[0], at[1], ["##...##", ".##.##.", "..###..", ".##.##.", "##...##", ".##.##.", "..###..", ".##.##.", "##...##"], { "#": m[LIGHT] }, "cloth"),
  // heavy chain at this size: one unbroken silver band, bright on top and grey along its lower edge, with a few soft link breaks
  savageChain: (c, tf, m, { pts, w = 1.3, links = [0.28, 0.5, 0.72], hi = SHINE, lo = SHADE, link = BASE }) => c.part(tf, tube(pts, [w, w]), m, ({ t, nx, ny }, u) => (nx * Math.sign(u) * 0.8 + ny > 0.1 ? lo : links.some((k) => Math.abs(t - k) < 0.035) ? link : hi), { edge: null, tag: "cloth" }),
  girlsCheck: (c, tf, m, { pts }) => c.part(tf, inPoly(pts), m, (_, u, v) => ((Math.floor(u / 2) + Math.floor(v / 2)) & 1 ? BASE : SHADE), { tag: "cloth" }), // small woven check
  // pixel lettering, moved with the body but never rotated
  myWorldPrint: (c, tf, m, { at, rows, tone = LIGHT }) => c.stamp(tf, at[0], at[1], rows, { "#": m[tone] }, "cloth"),
  // collar of a slipped-off jacket: finds where each sleeve starts on the canvas and flares out there, so it follows the arm through every pose
  dramaCollar: (c, tf, m, { sleeve = "dramaPatent" } = {}) => {
    const skins = [M.porcelain, M.honey].flat(), arm = (x, y) => c.tagAt(x, y) === "arm";
    for (const s of [-1, 1]) {
      let seam = [];
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        if (!arm(x, y) || !M[sleeve].includes(c.px[y * W + x])) continue;
        const [u, v] = tf.inv(x + 0.5, y + 0.5);
        if (u * s > 0 && v < 17 && [[1, 0], [-1, 0], [0, -1]].some(([i, j]) => arm(x + i, y + j) && skins.includes(c.px[(y + j) * W + x + i]))) seam.push([u * s, v]);
      }
      const far = ([u, v]) => Math.hypot(u + SHOULDER[0], v - SHOULDER[1]), near = Math.min(...seam.map(far));
      seam = seam.filter((q) => far(q) < near + 3); // the shoulder end only, not the cuff
      if (seam.length < 3) continue; // the sleeve is hidden, or its arm is drawn later
      const [cx, cy] = [0, 1].map((k) => seam.reduce((n, q) => n + q[k], 0) / seam.length), len = Math.hypot(cx + SHOULDER[0], cy - SHOULDER[1]), ax = (cx + SHOULDER[0]) / len, ay = (cy - SHOULDER[1]) / len;
      const at = ([along, out]) => [s * (cx + ax * along + ay * out), cy + ay * along - ax * out]; // along the arm, and across it toward the outside
      c.part(tf, inPoly([[-2.6, 6.6], [-0.8, 2.6], [-0.4, -3], [-1.4, -5.4], [2.6, -6], [3.8, 0], [3.6, 6.8]].map(at)), m, () => LIGHT, { tag: "cloth" });
    }
  },
  richManSpots: (c, tf, m, { at, block }) => { for (const [x, y] of block ? at : []) c.stamp({ fwd: () => tf.fwd(x, y) }, 0, 0, ["##", "##"], { "#": m[DEEP] }, "cloth"); if (!block) for (const [x, y, q = 1.4] of at) c.part(tf, ell(x, y, q, q * 1.1), m, () => DEEP, { edge: null, tag: "cloth", clip: ["cloth"] }); }, // small marks on cloth already painted
  // Dots on a fur sleeve that travel with the arm. List it in under: it paints nothing itself, it makes this one frame's canvas dot every sleeve of the given fur as soon as that sleeve is painted.
  // at: [[t, k]], t along the arm (0 shoulder, 1 wrist), k across it (-1 to 1, + is the upper or outer side). Dots are whole 2x2 blocks, so they stay round at any angle.
  richManSleeveDots: (c, _, m, { fur, at }) => {
    const part = c.part;
    c.part = function (tf, shape, ramp, tone, opt = {}) {
      part.call(this, tf, shape, ramp, tone, opt);
      if (ramp !== M[fur] || opt.tag !== "arm") return;
      const hits = []; // sleeve pixels, each with the point of the arm's centre line it belongs to
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const [u, v] = tf.inv(x + 0.5, y + 0.5), q = shape(u, v); if (q) hits.push({ t: q.t, w: q.w, p: [u - q.nx * q.w, v - q.ny * q.w] }); }
      const axis = (t) => hits.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a));
      if (hits.length) for (const [t, k] of at) {
        const o = axis(t), a = axis(t - 0.09).p, b = axis(t + 0.09).p, dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, out = o.p[0] < 0 ? 1 : -1;
        const [x, y] = tf.fwd(o.p[0] - dy / n * o.w * k * out, o.p[1] + dx / n * o.w * k * out), x0 = Math.round(x) - 1, y0 = Math.round(y) - 1;
        for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (shape(...tf.inv(x0 + i + 0.5, y0 + j + 0.5))) this.put(x0 + i, y0 + j, m[SHADE], "arm", ramp[INK]);
      }
    };
  },
  // Props that belong to one pose. They look for the hand on the canvas, so they appear only when an arm is really there.
  lemonadeLemon: (c, tf, m) => { // a lemon in the hand lifted beside the head
    let hit = null; // topmost arm pixel left of the body and above the shoulder
    const [sx, sy] = tf.fwd(-24, -8);
    for (let y = 0; y < sy && !hit; y++) for (let x = 0; x < sx; x++) if (c.tagAt(x, y) === "arm") { hit = [x, y]; break; }
    if (!hit) return;
    const [u, v] = tf.inv(hit[0] + 0.5, hit[1] + 0.5), cx = u + 0.4, cy = v - 2.8;
    const body = ell(cx, cy, 6.4, 5.2), nub = ell(cx - 6.6, cy - 0.6, 1.5, 1.5); // plain oval, one nub at the outer end
    c.part(tf, Object.assign((x, y) => body(x, y) || nub(x, y), { box: [cx - 9, cy - 7, cx + 9, cy + 7] }), m, (_, x, y) => { const d = x - cx + y - cy; return Math.hypot(x - cx + 2.2, y - cy + 1.8) < 1.3 ? SHINE : d < -1 ? LIGHT : d > 4 ? SHADE : BASE; }, { tag: "metal" });
    c.stamp(tf, cx + 2.4, cy - 5.6, [".g", "g."], { g: M.lemonadeLime[SHADE], ink: M.lemonadeLime[SHADE] }, "metal"); // leaf
  },
  lemonadeNozzle: (c, tf, m, { hose }) => { // garden-hose nozzle seen end on, hose dropping away below the hands
    const at = tf.fwd(-8, 14).map(Math.floor), at2 = tf.fwd(8, 15).map(Math.floor);
    if (c.tagAt(...at) !== "arm" || c.tagAt(...at2) !== "arm") return;
    c.part(tf, tube([[0, 15], [1, 22], [6, 29], [8, 40]], [1.9, 1.9]), M[hose], tubeTone, { tag: "metal" });
    c.part(tf, ell(0, 13, 4.8), m, (_, x, y) => { const d = Math.hypot(x, y - 13); return d < 2.2 ? INK : x + y - 13 < -2 ? SHINE : x + y - 13 > 2.6 ? SHADE : LIGHT; }, { tag: "metal" });
  },
};
const EXTRA = { // worn on the head
  drop: (c, tf, m, { at, len = 8 }) => c.part(tf, (u, v) => Math.abs(u - at[0]) < 2 && v > at[1] && v < at[1] + len, m, () => SHINE, { tag: "metal", edge: SHADE }),
  ear: (c, tf, m, { side = 1 }) => c.part(tf, ell(side * 23, 6, 3.2, 5), m, (_, u) => (u * side < 22.4 ? SHADE : BASE), { tag: "skin" }),
  stud: (c, tf, m, { at }) => c.part(tf, ell(at[0], at[1], 2.6), m, () => LIGHT, { tag: "metal" }),
  plate: (c, tf, m) => { // oversized letter earring, reduced to a ring and two bars
    const bar = (p) => c.part(tf, tube(p, [1.8, 1.8]), m, () => SHINE, { tag: "metal", edge: SHADE });
    bar([[26.4, 3], [30.6, 3.4], [31.4, 8], [29.4, 13], [26.8, 9], [26.4, 3]]); bar([[32, 5.6], [35.4, 6.4]]); bar([[33, 5], [32.4, 14.4], [35.4, 15]]);
  },
  visor: (c, tf, m, { dx = 0 }) => {
    const p = [[0, -23], [-13, -24], [-23, -20], [-23.6, -12], [-16, -8.4], [-6, -10], [0, -13.4], [6, -10], [16, -8.4], [23.6, -12], [23, -20], [13, -24]].map(([u, v]) => [u + dx, v + 1]);
    c.part(tf, blob(p), m, (_, u, v) => { const g = u + v * 0.9; return v < -20.4 ? LIGHT : g > -33 && g < -27 ? LIGHT : DEEP; }, { tag: "metal", edge: INK });
  },
  blackMambaHoop: (c, tf, m, { at, r = 4.4 }) => // big ring earring hanging from the lobe
    c.part(tf, (u, v) => { const d = Math.hypot(u - at[0], v - at[1]); return d <= r && d >= r - 1.7; }, m, (_, u, v) => (u - at[0] + v - at[1] < 0 ? SHINE : LIGHT), { tag: "metal", edge: null }),
  blackMambaClip: (c, tf, m, { pts }) => c.part(tf, tube(pts, [1.5, 1.5]), m, ({ t }) => (Math.floor(t * 6) % 2 ? LIGHT : SHINE), { tag: "metal", edge: null }), // jewelled hair clip
  blackMambaCurl: (c, tf, m, { at }) => c.stamp(tf, at[0], at[1], ["....#", "...#.", "...#.", "#..#.", ".##.."], { "#": m[DEEP] }, "face"), // one gelled hook at the hairline
  nextLevelHoop: (c, tf, m, { at, q = 5 }) => c.part(tf, Object.assign((u, v) => { const d = Math.hypot(u - at[0], v - at[1]); return d < q && d > q - 2; }, { box: [at[0] - q, at[1] - q, at[0] + q, at[1] + q] }), [m[BASE], ...m.slice(1)], () => SHINE, { edge: null, tag: "metal" }),
  nextLevelBand: (c, tf, m, { pts, w = 2, tone = LIGHT }) => c.part(tf, tube(pts, [w, w]), m, () => tone, { tag: "metal", edge: SHADE }), // hair tie or ornament
  // bleached lengths: recolours hair behind the head on the viewer's left below v = from, keeping its shading; "was" is the hair material
  nextLevelDip: (c, tf, m, { was, from = -4, fade = 8 }) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const p = y * W + x, i = M[was].indexOf(c.px[p]);
      if (c.tag[p] !== "hairback" || i < 0) continue;
      const [u, v] = tf.inv(x + 0.5, y + 0.5), k = (v - from) / fade + Math.sin(u * 0.9) * 0.25;
      if (u < 0 && k > 0) c.put(x, y, k >= 1 ? m[i] : mix(M[was][i], m[i], k > 0.5 ? 0.7 : 0.35), "hairback", k > 0.5 ? m[INK] : M[was][INK]);
    }
  },
  savageHoop: (c, tf, m, { at }) => c.part(tf, (u, v) => { const d = Math.hypot((u - at[0]) / 2.8, (v - at[1]) / 3.6); return d < 1 && d > 0.42; }, m, () => LIGHT, { edge: null, tag: "metal" }), // chunky oval hoop
  savageGems: (c, tf, m, { at }) => at.forEach(([u, v]) => c.stamp(tf, u, v, ["g"], { g: m[LIGHT] }, "face")), // star stickers under one eye
  savageKnot: (c, tf, m, { at }) => c.part(tf, ell(at[0], at[1], 6.4, 6), m, (_, u, v) => { // hair gathered behind the ear: only fills empty space, so it sits behind everything
    const x = u - at[0], y = v - at[1], d = Math.hypot(x + 1, y + 6);
    return d > 3 && d < 4.4 ? SHINE : x + y > 3.6 ? SHADE : BASE;
  }, { edge: INK, tag: "hairback", clip: [null, "hairback"] }),
  girlsHeadpiece: (c, tf, m) => { // Giselle's hologram clip: dark blade with a lit cyan lens
    c.part(tf, inPoly([[15, -20], [19, -31], [23, -26], [28, -27], [29, -15], [26, -5], [21, -10]]), m, (_, u, v) => (u - 22 + (v + 18) * 0.5 < -2 ? LIGHT : BASE), { tag: "metal", edge: INK });
    c.part(tf, ell(23.4, -17.4, 3.6), M.aqua, (_, u, v) => (Math.hypot(u - 23, v + 18) < 1.7 ? SHINE : LIGHT), { tag: "metal", edge: BASE });
  },
  girlsTie: (c, tf, m) => c.part(tf, tube([[24, -25], [27.4, -17], [26.6, -11]], [1.6, 2, 1.6]), m, ({ nx }) => (nx < 0.1 ? LIGHT : BASE), { tag: "metal", edge: DEEP }), // Karina's cuff round the root of the ponytail
  girlsClip: (c, tf, m) => { // Ningning's small silver claw clip at the root of the spikes
    c.part(tf, tube([[24, -13], [25.6, -9], [25.6, -4]], [1.6, 2.3, 1.6]), m, () => BASE, { tag: "metal", edge: DEEP });
    c.stamp(tf, 25, -9.6, ["#", "#"], { "#": m[SHINE] }, "metal");
  },
  girlsSheen: (c, tf, m, { at, len, side, tag, inset, tone }) => { // a short soft gloss streak measured in from the outer edge of a hanging lock, so it stays on the lock as it sways
    const y0 = Math.round(tf.fwd(0, at)[1]);
    for (let k = 0; k < len; k++) {
      const y = y0 + k, xs = [...Array(W).keys()].filter((x) => (x - 48) * side > 0 && c.tagAt(x, y) === tag);
      if (!xs.length) continue;
      const x = (side < 0 ? xs[0] : xs[xs.length - 1]) - side * inset, tip = k < 2 || k > len - 3;
      for (const q of tip ? [x] : [x, x - side]) if (c.tagAt(q, y) === tag) c.put(q, y, m[tone], tag, m[INK]);
    }
  },
  myWorldBand: (c, tf, m) => c.part(tf, tube([[-26, -9], [-23.4, -18], [-14, -25.6], [0, -28], [14, -25.6], [23.4, -18], [26, -9]], [0.8, 2.2, 2.6, 2.8, 2.6, 2.2, 0.8]), m, ({ ny }, u) => (ny < -0.1 && u < 2 ? LIGHT : BASE), { tag: "hair" }),
  myWorldGlasses: (c, tf, m) => { // thin dark frames that stay under the fringe and leave the eyes clear; over a closed eye the rim is lighter and sits lower, so skin shows under the lashes
    const open = (s) => { for (let v = 0; v < 10; v++) if (c.tagAt(...tf.fwd(s * 10.8, v).map(Math.floor)) === "eye") return true; return false; };
    const clip = ["skin", "face", "eye"], both = [-1, 1].map(open);
    for (const [i, s] of [-1, 1].entries()) {
      if (both[i]) c.part(tf, tube([[s * 3.6, 8.6], [s * 4.4, 12], [s * 8, 14.4], [s * 15, 14], [s * 19, 10], [s * 19.6, 3]], [0.7, 0.7]), m, () => DEEP, { edge: null, tag: "face", clip });
      else c.part(tf, tube([[s * 3.6, 10.6], [s * 4.4, 14.4], [s * 8, 17.2], [s * 15, 16.8], [s * 19, 13.4]], [0.55, 0.55]), m, () => BASE, { edge: null, tag: "face", clip: ["skin"] });
    }
    const d = both.some(Boolean) ? 0 : 2;
    c.part(tf, tube([[-3.6, 9 + d], [0, 8 + d], [3.6, 9 + d]], [0.7, 0.7]), m, () => (d ? BASE : DEEP), { edge: null, tag: "face", clip });
  },
  myWorldStreak: (c, tf, m, { pts, w }) => c.part(tf, tube(pts, w), m, tubeTone, { edge: null, tag: "hair", clip: ["hair"] }),
  myWorldClip: (c, tf, m) => { c.part(tf, tube([[-25, -17.6], [-20.4, -23], [-14, -27.6]], [1.6, 2.2, 1.6]), m, (_, u) => (u < -16 ? LIGHT : BASE), { tag: "metal" }); },
  dramaCuff: (c, tf, m, { side = 1 }) => { // silver cuff climbing the outer rim of the ear
    c.part(tf, tube([[23, 0.6], [26, 2.6], [26, 7], [24, 10.6]].map(([u, v]) => [u * side, v]), [1, 1.25, 1.25, 1]), m, (_, u, v) => (v < 5 ? SHINE : LIGHT), { tag: "metal", edge: DEEP });
  },
  dramaPin: (c, tf, m, { at }) => c.stamp(tf, at[0], at[1], ["ab", "bc"], { a: m[SHINE], b: m[LIGHT], c: m[DEEP] }, "metal"), // tiny piercing
  dramaMelt: (c, tf, m, { hair, from, to, side = 0 }) => { // hair colour melting into m between two heights, in small steps; side lets wind-blown ends count as longer
    const own = M[hair];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const p = y * W + x, i = ["hair", "hairback"].includes(c.tag[p]) ? own.indexOf(c.px[p]) : -1;
      if (i < 0) continue;
      const [u, v] = tf.inv(x + 0.5, y + 0.5), k = Math.round(Math.max(0, Math.min(1, (v + side * Math.max(0, -u - 24) - Math.abs(u) * 0.12 - from) / (to - from))) * 6) / 6;
      if (k > 0) { c.px[p] = mix(c.px[p], m[i], k); c.ink[p] = mix(c.ink[p], m[INK], k); }
    }
  },
  // hair ends fading into a second colour (m) in soft steps, level on screen however the head tilts; of: the hair's own material, from and span in px below the eyes
  armageddonDip: (c, tf, m, { of, from, span }) => {
    const ramp = M[of], y0 = tf.fwd(0, 0)[1];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, k = Math.min(6, Math.floor((y + 0.5 - y0 - from) / span * 6) + 1) / 6, j = ramp.indexOf(c.px[i]);
      if (k > 0 && j >= 0 && ["hair", "hairback"].includes(c.tag[i])) c.put(x, y, mix(ramp[j], m[j], k), c.tag[i], mix(ramp[INK], m[INK], k));
    }
  },
  // raised hood: covers the hair at the crown, sits behind the hair tips, arms and jacket lower down, and closes in on the shoulders
  armageddonHood: (c, tf, m) => {
    const outer = blob([[1, -36], [-14, -34], [-26, -25], [-32, -10], [-33.4, 6], [-30, 19], [-22, 29], [-12, 34], [12, 34], [22, 29], [30, 19], [33.4, 6], [32, -10], [26, -25], [15, -34]]);
    const hole = blob([[0, -27], [-13, -25], [-22, -16], [-25.6, -3], [-24.4, 11], [-18, 22], [-8, 27], [8, 27], [18, 22], [24.4, 11], [25.6, -3], [22, -16], [13, -25]]);
    const lining = blob([[0, -29.4], [-14, -27.4], [-24.2, -17.4], [-28, -3], [-27, 12], [-20, 24], [-8, 29.4], [8, 29.4], [20, 24], [27, 12], [28, -3], [24.2, -17.4], [14, -27.4]]);
    const rim = (u, v) => { const d = Math.hypot(u, v); return u > 8 && v > -30 && !outer(u + u / d * 2, v + v / d * 2); }; // the outermost pixel becomes ink, so the light edge sits just inside it
    const tone = (_, u, v) => (rim(u, v) ? LIGHT : lining(u, v) ? DEEP : u < -5 && v < -4 && Math.hypot(u, v + 1) > 31 ? LIGHT : u > 24 || v > 18 ? SHADE : BASE);
    for (const [low, clip] of [[6, undefined], [99, [null, "hairback", "hood"]]]) c.part(tf, Object.assign((u, v) => v < low && outer(u, v) && !hole(u, v), { box: outer.box }), m, tone, { tag: "hood", clip });
  },
  richManGlasses: (c, tf, m) => { // half-rims worn low: a pale lower rim under each eye, a dark bridge on the nose, a short temple into the hair
    for (const s of [-1, 1]) c.part(tf, tube([[1.6, 13], [3, 13.4], [4.6, 15], [8, 15.4], [12.6, 15.2], [16.4, 13], [18.4, 10.4], [22.6, 8.8]].map(([x, y]) => [s * x, y]), [0.6, 0.6]), m, () => BASE, { edge: null, tag: "metal" });
    c.stamp(tf, 0, 13, ["##"], { "#": m[DEEP] }, "metal");
  },
  richManStreak: (c, tf, m, { pts, w }) => c.part(tf, tube(pts, w), m, (q, u, v) => hairTone(false)({ ...q, w: 0 }, u, v), { edge: null, tag: "hair", clip: ["hair"] }), // a dyed streak on the hair above ear level
  kissNTellStreaks: (c, tf, m, { from, locks }) => { // highlights: each [side, start height, inset, width] tints hair at a steady distance inside its outer edge, so the streak follows the wave and the sway
    const ramp = M[from], hair = (x, y) => ["hair", "hairback"].includes(c.tagAt(x, y));
    for (const [side, start, inset, width] of locks) for (let y = 0; y < H; y++) {
      let edge = side < 0 ? 0 : W - 1; while (edge >= 0 && edge < W && !hair(edge, y)) edge -= side;
      const depth = tf.inv(edge + 0.5, y + 0.5)[1] - start, w = Math.min(width, 1 + depth / 3);
      if (depth > 0) for (let k = Math.round(inset); k < inset + w; k++) { const x = edge - side * k, i = hair(x, y) ? ramp.indexOf(c.px[y * W + x]) : -1; if (i > DEEP) c.put(x, y, m[i], c.tagAt(x, y), m[INK]); }
    }
  },
  kissNTellHoop: (c, tf, m, { at, rx = 4.2, ry = 5.4, w = 2 }) => { // hoop earring: a flat ring with its lower right side shaded
    const out = ell(at[0], at[1], rx, ry), hole = ell(at[0], at[1], rx - w, ry - w);
    c.part(tf, Object.assign((u, v) => out(u, v) && !hole(u, v), { box: out.box }), m, (_, u, v) => (u - at[0] + v - at[1] > 3.4 ? SHADE : LIGHT), { tag: "metal", edge: null });
  },
};

// ---------- Effects ----------
const FX = {
  note: ["...##.", "...###", "...#.#", "...#..", ".###..", "####..", ".##..."], pair: ["..#####", "..#####", "..#...#", "..#...#", ".##..##", "###.###", ".#...#."],
  heart: [".###.###.", "##+######", "#++######", "#########", ".#######.", "..#####..", "...###...", "....#...."], heartS: [".#.#.", "#####", "#####", ".###.", "..#.."], z: ["#####", "...#.", "..#..", ".#...", "#####"], zs: ["####", "..#.", ".#..", "####"],
  spark: ["...#...", "...#...", "..#+#..", "##+++##", "..#+#..", "...#...", "...#..."], sparkS: ["..#..", ".#+#.", "#+++#", ".#+#.", "..#.."], sparkT: [".#.", "#+#", ".#."], // four-point sparkles, large to tiny
};
const SPARK = rgb("#ffe58a");
function drawFx(c, list, color) {
  const id = { fwd: (x, y) => [x, y] }, col = rgb(color), dark = rgb("#17121f");
  for (const [n, x, y] of list) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c.stamp(id, x + dx, y + dy, FX[n], { "#": dark, "+": dark }, "fx");
    c.stamp(id, x, y, FX[n], { "#": n.startsWith("heart") ? rgb("#ff7d9c") : n.startsWith("spark") ? SPARK : col, "+": [255, 255, 255] }, "fx");
  }
}

// ---------- Animation ----------
// Offsets are added to the character's own stance, so attitude survives every state. arms: "own" keeps the idle pose.
const F = (o) => ({ tilt: 0, hx: 0, hy: 0, by: 0, sway: 0, lean: 0, eyes: "open", arms: "own", ady: 0, fx: [], ...o });
// Idle styles. A recipe picks one with idle: "shift"; the rest get tip. Each has the same four frames: 0 is the neutral start that every transition blends from, 1 breathes in, 2 smiles, 3 is a smiling blink.
//   poses: what idle draws for the pose a recipe names (keepArms: true skips this). Recipes keep naming the attitude; sing, cheer and sleep use the named pose as it is.
//   ease: px each brow point lifts [inner, middle, outer], so a fierce brow relaxes.
const IDLE = {
  tip: { // mitten arms; the brows ease on the breath, then the head tips against a slight counter-lean
    poses: { loose: "idleHang", down: "idleHang", dramaJacket: "idleHang", hip: "idleTuck", closeHip: "idleTuck", girlsHip: "idleTuck", girlsRest: "idleHang", blackMambaLoose: "idleFront", blackMambaHip: "idleFront" },
    frames: [F({}), F({ hy: 1, sway: 1, ady: 1, ease: [0.7, 0.4, -0.2] }), F({ tilt: 3.5, hy: 1, lean: -1.2, sway: 2.8, ady: 1, ease: [1.4, 0.8, -0.4], mouth: "soft" }), F({ tilt: 1.5, hy: 1, sway: 1, ady: 1, ease: [1.4, 0.8, -0.4], mouth: "soft", eyes: "shut" })] },
  shift: { // only a held-out loose arm changes, to a full one; head and body lean the same way, a small weight shift, and the outer brow stays put
    poses: { loose: "idleFull" },
    frames: [F({}), F({ hy: 1, sway: 1, ady: 1 }), F({ tilt: 2.5, hx: 1, hy: 1, lean: 1, sway: 2.4, ady: 1, ease: [1, 0.4, 0], mouth: "soft" }), F({ hy: 1, sway: 1, ady: 1, ease: [1, 0.4, 0], mouth: "soft", eyes: "shut" })] },
};
const STATES = {
  idle: { fps: 4, order: [0, 0, 0, 1, 1, 1, 2, 2, 0, 0, 1, 3], frames: IDLE.tip.frames }, // a recipe may pick another idle style; stance() swaps its frames in
  sing: { fps: 5, order: [0, 1, 2, 3], frames: [
    F({ arms: "sing", tilt: -3, mouth: "oh", eyes: "half", lean: -2, fx: [["note", 9, 22]] }),
    F({ arms: "sing", tilt: -7, hx: -1, hy: 1, mouth: "ah", lean: -4, sway: 3, ady: -2, brow: 1, fx: [["note", 7, 15], ["pair", 88, 32]] }),
    F({ arms: "sing", tilt: -2, mouth: "oh", eyes: "half", fx: [["note", 8, 8], ["pair", 89, 24]] }),
    F({ arms: "sing", tilt: 4, hx: 1, hy: 1, mouth: "ah", eyes: "shut", lean: 3, sway: -3, ady: -2, brow: 1, fx: [["pair", 87, 15]] }) ] },
  cheer: { fps: 6, order: [0, 1, 2, 3, 2, 1], frames: [
    F({ arms: "cheer", hy: 2, by: 1, tilt: 1, eyes: "half", ady: 3 }),
    F({ arms: "cheer", sway: -2, fx: [["heartS", 88, 20]] }),
    F({ arms: "cheer", hy: -1, by: -1, tilt: -2, eyes: "wink", mouth: "smirk", sway: -4, ady: -1, brow: 1, fx: [["heart", 87, 13]] }),
    F({ arms: "cheer", tilt: -1, eyes: "wink", mouth: "smirk", sway: -2, brow: 1, fx: [["heart", 87, 8]] }) ] },
  sleep: { fps: 1.5, order: [0, 1, 2, 1], frames: [
    F({ arms: "rest", tilt: 6, hy: 3, eyes: "sleep", mouth: "doze", fx: [["zs", 82, 14]] }),
    F({ arms: "rest", tilt: 7, hy: 4, by: 1, eyes: "sleep", mouth: "doze", fx: [["zs", 81, 15], ["z", 88, 7]] }),
    F({ arms: "rest", tilt: 7.5, hy: 5, by: 1, eyes: "sleep", mouth: "doze", fx: [["z", 88, 6]] }) ] },
  // given a gift: hands clasped at the chest, eyes squeezed into arches, a blush, a small hop. The same for everyone, like sleep.
  thanks: { fps: 6, order: [0, 1, 2, 1], frames: [
    F({ arms: "thanks", tilt: -2, hy: 2, by: 1, eyes: "joy", mouth: "beam", glow: 1, brow: 1, ady: 1, fx: [["sparkT", 5, 23], ["sparkS", 85, 22]] }),
    F({ arms: "thanks", tilt: -5, hx: -1, hy: -1, by: -1, eyes: "joy", mouth: "glee", glow: 1, brow: 2, sway: 3, ady: -1, fx: [["spark", 5, 14], ["sparkS", 86, 14], ["sparkT", 90, 31]] }),
    F({ arms: "thanks", tilt: -6, hx: -1, eyes: "joy", mouth: "glee", glow: 1, brow: 2, sway: 1, fx: [["sparkS", 5, 9], ["spark", 85, 11], ["sparkT", 4, 22]] }) ] },
};

// Everything a frame needs, as numbers: which recipe, how the head and body sit, where the arms are.
function stance(recipe, state, i = 0) {
  const r = state === "idle" ? { ...recipe, ...recipe.calm } : recipe; // calm: a quieter stance for idle only
  const idle = IDLE[r.idle || "tip"], f = (state === "idle" ? idle : STATES[state]).frames[i];
  const own = state === "sleep" ? 0 : (state === "cheer" ? r.tilt : r.base ?? r.tilt) || 0, full = state === "idle" || state === "cheer";
  const names = { own: state === "idle" && !r.keepArms ? r.pose.map((n) => idle.poses[n] || n) : r.pose, sing: [r.sing || r.pose[0], "mic"], cheer: r.cheer, rest: ["lapL", "lapR"], thanks: ["thanksL", "thanksR"] }[f.arms];
  return {
    r, f, arms: names.map((n, i) => armOf(r, i ? 1 : -1, n, f.ady)), held: names[0] === "holdTail" ? 1 : 0,
    head: [own * ({ idle: 0.35, cheer: 1 }[state] || 0.4) + f.tilt, (r.x || 0) + Math.round((r.headX || 0) * (full ? 1 : 0.6)) + f.hx, f.hy],
    body: [(r.lean || 0) * (state === "cheer" ? 1 : 0.5) + f.lean, (r.x || 0) + (r.bx || 0), f.by + (r.by || 0)],
  };
}
// ---------- Transitions ----------
// In-betweens come from the two stances they join, so recipes never mention them. Joints swing as angles, so limbs never collapse on the way.
const lerp = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : a + (b - a) * t);
const swing = ([ax, ay], [bx, by], t) => { // rotate and stretch one bone; a near half turn goes outward, never across the face
  const deg = (x, y) => Math.atan2(y, x) * 180 / Math.PI, wrap = (d) => ((d % 360) + 360) % 360, from = deg(ax, ay), up = wrap(deg(bx, by) - from);
  let turn = up > 180 ? up - 360 : up;
  if (Math.abs(turn) > 150) turn = wrap(180 - from) <= up ? up : up - 360;
  const q = (from + turn * t) * Math.PI / 180, near = 1 - 0.4 * (turn / 180) ** 2 * Math.sin(Math.PI * t), len = lerp(Math.hypot(ax, ay), Math.hypot(bx, by), t) * near; // a big swing comes toward the viewer, so it foreshortens
  return [Math.cos(q) * len, Math.sin(q) * len];
};
function blendArm(A, B, t) {
  if (A.name === B.name) return { ...(t < 0.5 ? A : B), p: lerp(A.p, B.p, t) };
  const near = t < 0.5 ? A : B, sub = (p, q) => [p[0] - q[0], p[1] - q[1]], add = (p, q) => [p[0] + q[0], p[1] + q[1]];
  const e = add(SHOULDER, swing(sub(A.p[0], SHOULDER), sub(B.p[0], SHOULDER), t)), w = add(e, swing(sub(A.p[1], A.p[0]), sub(B.p[1], B.p[0]), t));
  const a = A.a.sleeve && A.a.sleeve === B.a.sleeve ? { ...near.a, puff: lerp(A.a.puff ?? 0.8, B.a.puff ?? 0.8, t) } : near.a;
  return { ...near, a, soft: lerp(A.soft, B.soft, t), full: lerp(A.full, B.full, t), p: [e, w], hand: near.hand || "fist", slot: near.slot === "down" ? "side" : near.slot, mic: near.mic && sub(w, POSES.mic.p[1]) };
}
function between(A, B, t) { // eyes, mouth, effects, mic and paint order switch halfway
  const near = t < 0.5 ? A : B, place3 = (a, b) => lerp(a, b, t).map((v, i) => (i ? Math.round(v) : v));
  return { r: near.r, f: { ...near.f, sway: lerp(A.f.sway, B.f.sway, t), brow: lerp(A.f.brow || 0, B.f.brow || 0, t) }, held: lerp(A.held, B.held, t), head: place3(A.head, B.head), body: place3(A.body, B.body), arms: A.arms.map((a, i) => blendArm(a, B.arms[i], t)) };
}
const TRANSITIONS = [["idle", "sing"], ["idle", "cheer"], ["idle", "sleep"], ["sing", "cheer"]]; // played backwards for the way back; other pairs go through idle
const STEPS = [1 / 3, 2 / 3];
const LATER = { states: ["thanks"], transitions: [["idle", "thanks"]] }; // added after the first set shipped: their frames go on the end of the strip, so no earlier index moves

function paint({ r, f, arms, held, head: [tilt, hx, hy], body: [lean, bx, by] }) {
  const c = new Canvas(), head = place(HEAD, tilt, hx, hy, 26), body = place(BODY, lean, bx, by, 24);
  const draw = (at) => arms.forEach((a, i) => a.slot === at && drawArm(c, r, body, i ? 1 : -1, a));
  draw("behind");
  drawHair(c, r, head, f.sway, "back", tilt);
  const style = HAIR[r.hair.style];
  const { tail = [], tailLoose = [] } = style, same = tail.length === tailLoose.length && tail.every((l, i) => l[0].length === tailLoose[i][0].length && l[1].length === tailLoose[i][1].length);
  for (const [p, w] of held > 0 && held < 1 && same ? lerp(tailLoose, tail, held) : held > 0.5 ? tail : tailLoose) c.part(body, tube(sway(p, f.sway * 0.6), w), M[r.hair.color], hairTone(false), { tag: "hairback", edge: INK });
  for (const [k, m, o = {}] of r.under || []) WEAR[k](c, body, M[m], o);
  draw("down");
  c.part(body, blob(TORSO), M[r.skin], (q, u, v) => (v < 1 ? SHADE : torsoTone(q, u, v)), { tag: "body" });
  for (const [k, m, o = {}] of r.wear) WEAR[k](c, body, M[m], o);
  draw("side");
  for (const [k, m, o = {}] of r.over || []) WEAR[k](c, body, M[m], o);
  drawFace(c, r, head, f);
  drawHair(c, r, head, f.sway, "front", tilt);
  for (const [k, m, o = {}] of r.extra || []) EXTRA[k](c, head, M[m], o);
  draw("front");
  finish(c, r);
  drawFx(c, f.fx, r.fx);
  const buf = Buffer.alloc(W * H * 4);
  c.px.forEach((p, i) => p && buf.set([...p, 255], i * 4));
  return buf;
}
function finish(c, r) { // hair shadow on the face, ink on the silhouette, rim light just inside its right side
  const t = c.tag.slice(), at = (x, y) => (x < 0 || x >= W || y < 0 ? null : y >= H ? "off" : t[y * W + x]), skin = M[r.skin], rim = rgb(r.rim);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = at(x, y), i = y * W + x;
    if (!k) continue;
    if (k === "skin" && (at(x, y - 1) === "hair" || at(x, y - 2) === "hair" || at(x - 1, y - 1) === "hair")) c.px[i] = skin[SHADE];
    if (!at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1)) c.px[i] = c.ink[i] || c.px[i];
    else if (["hair", "hairback", "arm", "cloth"].includes(k) && !at(x + 2, y) && x > 44) c.px[i] = mix(c.px[i], rim, 0.28);
  }
}

// ---------- Recipes ----------
const SHIFT = [[-5, -1], [-8.6, 2], [-10, 9], [-13, 14], [-10.6, 21], [-12, 28], [-14, 42], [14, 42], [12, 28], [10.6, 21], [13, 14], [10, 9], [8.6, 2], [5, -1], [0, 2]];
const TUBE_TOP = [[-13, 9], [-6, 8.6], [0, 9.6], [6, 8.6], [13, 9], [12.6, 19], [0, 20], [-12.6, 19]];
const WAIST = (y) => [[-14, y], [0, y + 1], [14, y], [16, 46], [-16, 46]];
// Four faces, one per member, identical in every era: an era recipe may only change the iris colour (eye).
// turn and base (the resting head tilt) are here too, since both affect how the eyes land on the pixel grid.
const FACES = {
  karina:   { turn: 0, base: -4, eyes: { slant: 0.8, lid: 0.3, tall: 1.06, wide: 0.96, flick: 2.4 }, brows: { rise: 1.8, arch: 1.6, inner: -0.6, w: 0.95 } },             // almond, level; short arched brow pulled down
  giselle:  { turn: 0, base: -8, eyes: { slant: 2.6, lid: 1.4, tall: 0.92, wide: 1.08, flick: 4 }, brows: { rise: 3.4, arch: -0.6, inner: -0.6, w: 1.15 } },               // long, narrow, winged; straight strong brow
  winter:   { turn: -1, eyes: { slant: -0.8, lid: -0.4, tall: 1.12, wide: 0.94, flick: 1.8 }, brows: { rise: -0.6, arch: 0.8, inner: 1.8, w: 0.8 }, flush: 0.75 }, // round, turned down; flat soft brow, flushed
  ningning: { turn: 0, base: -8, eyes: { slant: 1.8, lid: 0.2, tall: 1, wide: 1.1, flick: 3.4, lashes: 2 }, brows: { rise: 2.8, arch: 1.5, inner: -1, w: 1 } },           // widest, extra lash; sharp high brow
};
const WINTER_STANCE = { x: -3, bx: 0, tilt: -10, lean: 3, pose: ["loose", "hip"] };
// MY WORLD: the shared white track jacket, worn open. Two fronts with a gold zip, plus the sleeves.
const myWorldJacket = (inner, hem = 29) => [-1, 1].flatMap((s) => {
  const at = (pts) => pts.map(([x, y]) => [s * x, y]);
  return [["panel", "myWorldWhite", { free: true, pts: at([[5, -2], [10, 1], [14.6, 5], [15, 14], [14.6, hem], [inner + 1, hem + 0.6], [inner, 18], [inner, 8]]) }], ["line", "gold", { w: 0.6, tone: BASE, pts: at([[5, 0], [inner, 8], [inner, 18], [inner + 0.8, hem]]) }]];
});
const myWorldSleeve = { sleeve: "myWorldWhite", puff: 1.3, to: 0.9, bands: [[0.74, "myWorldNavy", 0.045]] };
// ---------- How to add an era ----------
// Add "<era-slug>": { base, karina, giselle, winter, ningning } to ERAS and run node gen.cjs. Sprites, sheets, sprites.json and preview.html follow ERAS.
// Do not edit shared code or another era. New HAIR styles, MOUTHS, materials (M) or POSES are fine: add them under a new name.
//
// base (shared by the era): skin, blush, rim (edge light on the right), fx (notes and zs colour), brow (colour). A member may override any of them.
// Fixed per member, never changed by an era: ...FACES.<member> (eye shape, lid, lashes, brow shape, head turn, idle tilt). Spread it first; do not set eyes, brows, turn or base after it.
// Automatic: the transition frames between states. They are worked out from pose, cheer, sing, x, tilt, lean and so on, so a recipe never describes them; just look at them (frames 15 on).
//   A new pose drawn over the torso but under the hair must be added to SIDE; its layer: "behind" puts it behind everything. Give tail and tailLoose the same number of points so the hair can blend.
// Fixed for everyone: the sleep pose (elbows bent, hands together low in front), the thanks pose (hands together at the chest, eyes in arches, sparkles), the mic arm in sing, and all timing in STATES. There is no field for sleep or thanks.
//   thanks draws both arms in front of hair, jackets and anything in over, the same way a hand-to-chin cheer pose does. Look at its frames (23 on) when an outfit has something big on the chest or upper arm.
// Per era, required: hair { style, color }, eye (iris colour, the only eye change allowed), lip, mouth (a MOUTHS key), pose [left, right], cheer [left, right], wear.
//   Left and right are the viewer's. Idle (pose) stays calm: arms down or one hand on the hip. The figurine's own pose goes in cheer.
// Per era, optional:
//   hair.roots, hair.tips   material blended in at the crown or the ends
//   x, bx, by               shift the whole figure, the body only (sideways), the body only (down), in px
//   tilt, lean              head and body angle in degrees: full in cheer, eased in the other states
//   headX, calm, sing       head-only shift; stance overrides for idle only; left arm pose in sing (defaults to pose[0])
//   idle, keepArms          idle style, an IDLE key (defaults to tip); keepArms: true draws pose as named in idle too, instead of the style's quiet arms
//   arms, armL, armR        { sleeve, from, to, puff, shiny, edge, glove, bands: [[t, material, thickness]] }; t, from and to run 0 (shoulder) to 1 (wrist)
//   under, over, extra      clothes behind the torso, clothes over torso and arms, things worn on the head
//   flush, mole             blush strength 0 to 1; [x, y] of a beauty mark on the face
// wear, under, over and extra are lists of [primitive, material, options], painted in order. Body space: [0, 0] is the base of the neck, +y is down, shoulders near x = +-14, waist near y = 21.
//
// HAIR styles (shape only, any hair colour)
//   karinaWhiplash    long, centre parting, streaming to the viewer's right
//   giselleWhiplash   long centre curtain, sweeping out to both sides
//   winterWhiplash    full bob, long clumped bangs
//   ningningWhiplash  slicked back with a low ponytail, ears showing
//   karinaDirty       short bob, one side kicked out, the other hanging long
//   giselleDirty      long, see-through bangs, streaming right
//   winterDirty       big soft waves pushed to one side
//   ningningDirty     sleek, heavy, centre parted, very long
//   blackMambaKarinaHair    long, dead straight, one side tucked behind the ear, the other a sheet in front of the shoulder
//   blackMambaGiselleHair   centre parting pulled back off the forehead, soft S-waves over both shoulders
//   blackMambaWinterHair    big crimped mane, off-centre parting, zigzag waves wide and long on both sides
//   blackMambaNingningHair  slicked centre parting, ears showing, low ponytail behind one shoulder (has tail and tailLoose)
//   nextLevelKarinaHair     centre parting, slicked into two high tails hanging clear of the shoulders
//   nextLevelGiselleHair    half-up knot at the crown, see-through bangs, straight lengths to the waist
//   nextLevelWinterHair     slicked up into one high ponytail arcing down the viewer's left, a few loose bangs
//   nextLevelNingningHair   short, side parted, one long sweep to the viewer's left, a flick at the nape
//   savageKarinaHair        long and straight, one side behind the ear, the other lying down the chest
//   savageGiselleHair       deep side parting, big sweep over the brow, very long, streaming right in points
//   savageWinterHair        gathered up at the back, wispy see-through fringe, thin loose strands past the ears
//   savageNingningHair      half up, ear showing, side-swept fringe, long straight lengths in front of both shoulders
//   girlsKarinaHair         slicked high ponytail falling to the viewer's right, two long strands framing the face
//   girlsGiselleHair        blunt full fringe, side locks tapering into long straight lengths
//   girlsWinterHair         very long and straight, wispy fringe, one side down the front, the other behind the ear
//   girlsNingningHair       side parted and pinned up, spiky ends fanning out of the clip, one thin loose strand
//   myWorldKarinaHair       long and airy, swept back under a headband, one side in front of the shoulder
//   myWorldGiselleHair      very long and straight, centre parted, tapered fronts to the chest
//   myWorldWinterHair       sleek chin-length bob, side parting, blunt ends turned in
//   myWorldNingningHair     loose bun, ears out, a thin tendril each side
//   dramaKarinaHair         sleek shoulder-length lob, off-centre parting, tucked behind the viewer-right ear
//   dramaGiselleHair        very long, windswept to the viewer's left, wispy see-through bangs
//   dramaWinterHair         straight and waist-length, centre curtain, a jaw-length layer flicking out
//   dramaNingningHair       two sleek sheets in front of both shoulders, side-swept strands over the forehead
//   armageddonKarinaHair    soft full fringe, thick layers to the chest with flicked ends
//   armageddonGiselleHair   straight cut fringe, two flat sheets of very long hair, the right one lifting away
//   armageddonWinterHair    choppy collarbone bob made to spill out of a hood, fringe swept across
//   armageddonNingningHair  sleek side parting, everything falling over the viewer's left shoulder
//   richManKarinaHair       choppy micro fringe, long straight layers in front of both shoulders
//   richManGiselleHair      twisted up into short uneven spikes, ears showing, two thin braids in front
//   richManWinterHair       side parting, fringe swept across and flicking up past the ear, the other side long
//   richManNingningHair     sleek, side parting, one heavy side long in front, the other tucked behind the ear
//   lemonadeKarina          long loose waves, one side over the shoulder, the other lifting away in two flicks
//   lemonadeGiselle         straight and heavy to the waist, side-swept see-through bangs, blunt ends
//   lemonadeWinter          blunt jaw-length bob, one side a smooth curtain, the other tucked behind the ear
//   lemonadeNingning        very long and sleek, deep side parting, one swoop over the forehead, blown right
//   kissNTellKarinaHair     sleek centre parting tucked behind both ears, straight curtain streaming right
//   kissNTellGiselleHair    deep side parting, one heavy wave draped past the eye and down over the chest
//   kissNTellWinterHair     scalloped cloud of loose curls from temple to shoulder, curly pieces on the forehead
//   kissNTellNingningHair   side parted, big rolling waves over one shoulder, the other side slim behind the ear
// WEAR primitives (wear, under, over)
//   panel  { pts, sharp, tone, free }  filled shape: smooth, or straight-edged with sharp; one flat tone with tone; clipped to the body unless free
//   line   { pts, w, tone }            thin stroke: seams, belts, trim, lettering
//   chain  { pts, w }                  beaded stroke: necklaces
//   fluff  { at: [[x, y, radius]] }    puffs merged into one soft mass: fur
//   Era-made primitives (each written for one outfit; read its code before reusing it)
//   blackMambaGlint { at: [[x, y]] }             sequin glints: single bright pixels, only where cloth is already painted
//   nextLevelPuff { at, q }                      ball sleeve of radius q over the upper arm
//   nextLevelLace { at }                         crossed lacing, hand-set pixels
//   savageChain { pts, w, links, hi, lo, link }  heavy chain as one unbroken band with a few link breaks
//   girlsCheck { pts }                           straight-edged panel filled with a small woven check
//   myWorldPrint { at, rows, tone }              pixel lettering, moved with the body but never rotated
//   dramaCollar { sleeve }                       collar of a slipped-off jacket; finds where each sleeve of that material starts, so list it in over
//   richManSpots { at, block }                   small dark marks on cloth: round dots, or 2x2 blocks with block
//   richManSleeveDots { fur, at: [[t, k]] }      dots that travel with a sleeve of the given fur material; list it in under (it hooks that frame's canvas, paints nothing itself)
//   lemonadeLemon {}                             a lemon in a hand lifted beside the head; drawn only when an arm is really there (pose lemonadeLift)
//   lemonadeNozzle { hose }                      hose nozzle held in both hands, hose (a material) dropping below; drawn only with the lemonadeAimL and lemonadeAimR arms
//   Ready-made lists: myWorldJacket(inner, hem) returns the wear entries of an open white track jacket; myWorldSleeve is its matching arms value
//   Ready-made pts: SHIFT (dress or tank to the hem), TUBE_TOP, WAIST(y) (skirt or trousers from y down)
// EXTRA primitives (extra; head space, [0, 0] is between the eyes)
//   drop { at, len } long earring; stud { at } round earring; ear { side } a visible ear (use the skin material); visor { dx } goggles on the forehead; plate {} oversized letter earring
//   Era-made (each written for one look; read its code before reusing it)
//   earrings and metal:  blackMambaHoop { at, r } big ring; nextLevelHoop { at, q } thin ring; savageHoop { at } chunky oval; kissNTellHoop { at, rx, ry, w } flat ring; dramaCuff { side } cuff on the rim of the ear; dramaPin { at } tiny piercing
//   in the hair:         blackMambaClip { pts } jewelled clip; nextLevelBand { pts, w, tone } hair tie or ornament; girlsTie {} cuff at the root of a high ponytail; girlsClip {} small claw clip; girlsHeadpiece {} dark blade with a cyan lens
//                        myWorldBand {} headband; myWorldClip {} clip at the viewer-left temple; savageKnot { at } hair gathered behind the ear (use the hair material; fills empty space only); armageddonHood {} raised hood around the head
//   on the face:         blackMambaCurl { at } one gelled hook at the hairline (hair material); savageGems { at: [[x, y]] } stickers under an eye; myWorldGlasses {} thin dark frames; richManGlasses {} half-rims worn low
//   hair recolouring:    nextLevelDip { was, from, fade } bleached lengths behind the head on the viewer's left; dramaMelt { hair, from, to, side } hair melting into the material between two heights
//                        armageddonDip { of, from, span } ends fading into the material, level on screen; myWorldStreak { pts, w } and richManStreak { pts, w } a dyed streak, clipped to the hair
//                        kissNTellStreaks { from, locks: [[side, start, inset, width]] } highlights that follow the outer edge of the hair; girlsSheen { at, len, side, tag, inset, tone } gloss streak on a hanging lock
//                        (was, hair, of and from name the hair's own material, so the primitive can find its pixels)
// Materials (M)
//   hair:    espresso dark brown; coal blue-black; jet neutral black; coral pink; peach light orange-pink; orange vivid orange; cocoa red-brown; midnight navy-black
//   clothes: black matte black; leather glossy black; denim slate blue; graphite warm grey; cloud white fluff; fur cream; aqua, cobalt, red as named
//   metal:   steel silver; gold
//   skin:    porcelain pale and cool; honey fair and warm
//   Era-made (named after the era that added them; free to reuse)
//   black-mamba  hair: blackMambaNavy blue-black, blackMambaCopper rose copper, blackMambaCopperDeep the same darker, blackMambaPlatinum pale gold blonde, blackMambaWine dark red-brown
//                clothes (sequins): blackMambaPeriwinkle blue-violet, blackMambaLilac silver-lilac, blackMambaPink, blackMambaChampagne soft gold
//   next-level   hair: nextLevelRaven black with a violet gloss, nextLevelPlum dark brown with a magenta gloss, nextLevelLilac bleached lilac, nextLevelScarlet bright red
//                clothes: nextLevelIndigo raw blue denim, nextLevelTiedye washed violet denim, nextLevelPetal pale pink cotton; nextLevelPlain flat indigo and nextLevelHem one light row, both for sleeve tricks
//   savage       hair: savageWine black-brown with a red cast, savageNight black lit by blue (also cloth), savageCopper copper brown
//                clothes: savageSky blue, savageLilac violet, savageWhite cool white, savageTee dark blue with a light outline; glove: savagePale porcelain hand with a darker outline
//   girls        hair: girlsViolet violet-black, girlsAuburn, girlsAsh ash blonde, girlsRose rose copper
//                clothes: girlsMauve grey mauve, girlsKhaki, girlsTweed olive grey; girlsGlove leather fist with a light edge (glove), girlsCuff dark wrist fold (band)
//   my-world     hair: myWorldBlonde, myWorldRaven black with a violet gloss, myWorldLilac pink-lilac streak
//                clothes: myWorldWhite cool white, myWorldNavy, myWorldPink hot pink, myWorldSky pale blue, myWorldJean mid-blue denim
//   drama        hair: dramaIndigo blue-black, dramaRaven greyed blue-black, dramaCoal near-black with a cold blue gloss, dramaWine muted wine, dramaRoot black-brown
//                clothes: dramaPatent glossy blue-lit leather, dramaKnit matte black jersey, dramaSky bright blue denim
//   armageddon   hair: armageddonAsh ash blonde, armageddonLime pale yellow-green, armageddonMint pale grey-green, armageddonSilver silver with a sage cast, armageddonGreen soft green, armageddonRaven black with a lighter outline
//                clothes: armageddonMocha brown, armageddonBomber blue-black, armageddonCorset cool grey, armageddonHoodie charcoal
//   rich-man     hair: richManLime pale yellow-green, richManMoss dark green streak, richManUmber dark red-brown
//                clothes: richManPink magenta, richManWine, richManNavy, richManSnow pale ice fur, richManFrost the same one step down, richManGloss black leather with a blue-grey outline, richManCollar the same with a light edge; metal: richManRim grey glasses rim
//   lemonade     hair: lemonadePink hot pink, lemonadeViolet deep violet, lemonadePlatinum, lemonadeYellow lemon yellow (also cloth and the lemon)
//                clothes: lemonadeWine dark red, lemonadeShirt blue-white, lemonadeLime, lemonadeRoyal royal blue, lemonadeCandy candy pink
//   kiss-n-tell  hair: kissNTellRaven neutral black, kissNTellBlonde pale blonde, kissNTellMocha black-brown, kissNTellCaramel caramel highlights
//                clothes: kissNTellYellow, kissNTellPink, kissNTellWhite cool white (also metal), kissNTellSky pale blue, kissNTellPlum
// POSES (written for the viewer's left arm, mirrored for the right)
//   calm, for idle:  down straight, behind the torso; loose relaxed, clear of the body; close tight to the side; hip hand on hip, elbow out; closeHip the same, elbow in
//   for cheer:       swing arm out from the side; waist hand on the waist; raise flung up and out, open hand; belly hand on the stomach; behind arm up, hand behind the head
//                    nape hand behind the neck; away arm wide and low; holdTail gripping a ponytail (also swaps in the held tail); holdHair holding long hair
//                    cross forearm across the front; foldLow and foldHigh the two halves of folded arms
//   used by STATES:  lapL and lapR asleep; thanksL and thanksR given a gift; mic singing
//   Era-made, all for cheer unless noted. A pose may also set layer: "side" or "down" itself in place of a SIDE entry (girlsRest, girlsHip, girlsBack).
//   calm, for idle:  blackMambaLoose and blackMambaHip loose and hip drawn in front of long hair; girlsHip hand on the hip, elbow in; girlsBack hand behind the back; dramaJacket hanging loose with room for a big sleeve
//   hand at the face: blackMambaChin, nextLevelChin, savageChin, dramaChin under the chin; savageCheek, richManJaw at the side of the chin; girlsLips, richManLip at the mouth; nextLevelProp cheek on the hand
//                    myWorldGlasses and richManSpecs at the rim of glasses; nextLevelCall hand up beside the ear
//   open hand up:    blackMambaPoint one finger up beside the head; blackMambaOpen arm out, open hand; savageClaw, girlsWave, dramaFan, myWorldPalm open hand beside the face; kissNTellThrow open palm throwing a kiss
//   arm raised:      armageddonHood hand on the edge of a hood; lemonadeLift arm thrown up (holds the lemon); kissNTellInHair hand pushed into the hair; kissNTellRaise elbow up, fist beside the head
//   at the body:     girlsUnder forearm folded low across the front; girlsRest gloved fist resting on the skirt; girlsLock holding a long front lock; myWorldLapel and armageddonLapel holding a jacket front
//                    dramaOpen arm drawn out, opening a jacket; lemonadePocket hand on the front of the shorts; lemonadeTie tugging a tie; lemonadeAimL and lemonadeAimR both hands on a hose nozzle
//   HANDS (a pose's hand): fist, grip, splay; era-made blackMambaPoint one finger, blackMambaOpen and kissNTellMitt open palms, girlsFist a rounder fist, myWorldPoint fingertips
// Check a new era: every frame keeps a 1 px margin at the top, left and right, and the outfit reads on grey and on near-black (sheet-small.png).
const ERAS = {
  "black-mamba": { // pale skin under violet light; sequins in silver, pink, gold and lilac, one colour each
    base: { skin: "porcelain", blush: "#ee8fa6", rim: "#c9a8ff", fx: "#e2c8ff", brow: "#241a20" },
    karina: { // straight blue-black hair tucked behind one ear, big hoop, silver bralette, periwinkle sequin skirt
      ...FACES.karina, hair: { style: "blackMambaKarinaHair", color: "blackMambaNavy" }, eye: "#5b4c8c", lip: "#c0626e", mouth: "karinaD", mole: [5, 20],
      x: 1, tilt: -6, lean: 2, pose: ["blackMambaLoose", "loose"], cheer: ["blackMambaPoint", "hip"],
      armL: { bands: [[0.86, "steel", 0.06]] },
      wear: [
        ["panel", "blackMambaPeriwinkle", { pts: WAIST(25) }], ["line", "steel", { pts: [[-11, 25.4], [0, 26.4], [11, 25.4]], w: 0.8 }],
        ["panel", "steel", { pts: [[-13, 6], [-8.6, 1.4], [-5.6, 5], [0, 7.4], [5.6, 5], [8.6, 1.4], [13, 6], [12.4, 16.4], [0, 17.8], [-12.4, 16.4]] }],
        ["panel", "black", { sharp: true, tone: BASE, pts: [[-4.6, 5.4], [0, 7.4], [4.6, 5.4], [0, 11.6]] }],
        ["blackMambaGlint", "blackMambaPeriwinkle", { at: [[-8, 29], [-2, 31.6], [5, 29], [9, 32], [-11, 32.4]] }],
      ],
      extra: [["ear", "porcelain"], ["blackMambaHoop", "steel", { at: [25, 15] }]],
    },
    giselle: { // rose-copper hair pulled back, soft waves; pink halter dress with a flared skirt and a jewelled collar
      ...FACES.giselle, hair: { style: "blackMambaGiselleHair", color: "blackMambaCopper", tips: "blackMambaCopperDeep" }, eye: "#8a6650", lip: "#c66a72", mouth: "giselleD",
      x: 0, tilt: 6, lean: -2, pose: ["blackMambaHip", "loose"], cheer: ["raise", "waist"],
      armR: { bands: [[0.8, "gold", 0.07]] },
      wear: [
        ["panel", "blackMambaPink", { pts: [[-4.6, -4], [4.6, -4], [7, 0], [11, 8], [13, 13], [10.6, 21], [12, 28], [14, 42], [-14, 42], [-12, 28], [-10.6, 21], [-13, 13], [-11, 8], [-7, 0]] }],
        ["panel", "blackMambaPink", { free: true, pts: [[-10.6, 22], [0, 23], [10.6, 22], [18, 34], [20, 44], [-20, 44], [-18, 34]] }],
        ["line", "steel", { pts: [[-10, 21.6], [0, 22.6], [10, 21.6]], w: 0.9, tone: SHINE }],
        ["panel", "steel", { sharp: true, tone: SHINE, pts: [[0, 2], [3, 5], [0, 8], [-3, 5]] }],
        ["blackMambaGlint", "blackMambaPink", { at: [[-5, 8], [4, 12], [-2, 16], [-9, 28], [3, 27], [10, 30], [-3, 31.4]] }],
      ],
    },
    winter: { // wide crimped platinum mane; one-shoulder champagne gold dress with a single sheer sleeve
      ...FACES.winter, hair: { style: "blackMambaWinterHair", color: "blackMambaPlatinum" }, eye: "#5f8fb4", lip: "#cc7c84", mouth: "winterD", brow: "#8a6a48", flush: 0.55,
      x: 1, tilt: -8, lean: 2, pose: ["loose", "blackMambaLoose"], cheer: ["waist", "blackMambaOpen"],
      armR: { sleeve: "blackMambaChampagne", puff: 1.2, to: 0.9, shiny: true },
      wear: [
        ["panel", "blackMambaChampagne", { pts: [[9, 0.6], [14, 4.4], [13, 10], [11.4, 15], [10.4, 21], [12, 27], [14, 42], [-14, 42], [-12, 27], [-10.4, 21], [-11.4, 15], [-13, 10], [-12.6, 8.4], [-3, 7], [4, 3.4]] }],
        ["line", "blackMambaChampagne", { pts: [[-12.6, 8.8], [-3, 7.4], [4, 3.8], [9, 1]], w: 0.9, tone: SHINE }],
        ["line", "blackMambaChampagne", { pts: [[-10, 21.4], [0, 22.4], [10, 21.4]], w: 0.8, tone: SHINE }],
        ["blackMambaGlint", "blackMambaChampagne", { at: [[-6, 12], [3, 10], [7, 16], [-3, 17], [-7, 27], [5, 28]] }],
      ],
    },
    ningning: { // slick wine-dark ponytail with a crystal clip; lilac sequin romper, pointed shoulders, black V, crystal belt, one glove
      ...FACES.ningning, hair: { style: "blackMambaNingningHair", color: "blackMambaWine" }, eye: "#8d6c58", lip: "#b8605e", mouth: "ningningW", mole: [15.4, 14.4],
      x: -2, tilt: 4, lean: -2, pose: ["loose", "hip"], cheer: ["hip", "blackMambaChin"],
      armR: { bands: [[0.89, "steel", 0.05]] },
      wear: [
        ["panel", "blackMambaLilac", { pts: [[-5, -1], [-9, 1.4], [-14, 4], [-13, 10], [-11.4, 15], [-10.4, 21], [-12, 27], [-14, 42], [14, 42], [12, 27], [10.4, 21], [11.4, 15], [13, 10], [14, 4], [9, 1.4], [5, -1], [0, 3]] }],
        ["panel", "porcelain", { sharp: true, tone: BASE, pts: [[-4.4, -1], [4.4, -1], [0, 13]] }], ["panel", "black", { sharp: true, tone: BASE, pts: [[-3, 5], [3, 5], [0, 14.6]] }],
        ["panel", "steel", { pts: [[-11, 19.4], [0, 20.4], [11, 19.4], [11.6, 23.6], [0, 24.8], [-11.6, 23.6]] }],
        ["blackMambaGlint", "blackMambaLilac", { at: [[-8, 9], [8, 12], [-6, 16], [-7, 29], [6, 30]] }],
      ],
      over: [["panel", "blackMambaLilac", { free: true, sharp: true, tone: LIGHT, pts: [[-8, 0.6], [-17.4, 3], [-15.6, 8.6], [-10.6, 7]] }], ["panel", "blackMambaLilac", { free: true, sharp: true, tone: LIGHT, pts: [[8, 0.6], [17.4, 3], [15.6, 8.6], [10.6, 7]] }]],
      extra: [["blackMambaCurl", "blackMambaWine", { at: [8.6, -14.6] }], ["blackMambaClip", "steel", { pts: [[11, -27], [19, -19]] }], ["drop", "steel", { len: 8, at: [-23, 10] }], ["drop", "steel", { len: 8, at: [23, 10] }]],
    },
  },
  "next-level": { // black light: violet-tinted black hair and one red head, blue and violet denim, silver
    base: { skin: "porcelain", blush: "#e8829c", rim: "#d58be6", fx: "#e6b6ff", brow: "#221820" },
    karina: {
      ...FACES.karina, hair: { style: "nextLevelKarinaHair", color: "nextLevelRaven" }, eye: "#7a5f94", lip: "#c4687a", mouth: "karinaD", mole: [5, 20],
      x: 1, tilt: -5, lean: 2, pose: ["loose", "loose"], cheer: ["waist", "nextLevelChin"],
      armL: { bands: [[0.84, "steel", 0.06]] }, armR: { sleeve: "nextLevelTiedye", from: 0.4, to: 0.9, puff: 0.7 },
      wear: [["panel", "leather", { pts: [[-13, 6], [-9, 1], [-6.4, 3], [0, 9], [6.4, 3], [9, 1], [13, 6], [12.6, 21], [0, 22.6], [-12.6, 21]] }], ["line", "leather", { pts: [[-10.4, 10.4], [-6, 11.8], [-1, 11.4]], w: 1 }], ["panel", "nextLevelTiedye", { pts: WAIST(23) }], ["line", "steel", { pts: [[-5, 0], [-3, 4], [0, 5.6], [3, 4], [5, 0]], w: 0.6, tone: BASE }], ["line", "steel", { pts: [[0, 5.6], [0, 7.4]], w: 1.1, tone: LIGHT }]],
      extra: [["nextLevelBand", "steel", { pts: [[-26.6, -24.4], [-25, -18.4]], w: 1.8 }], ["nextLevelBand", "steel", { pts: [[26.6, -24.4], [25, -18.4]], w: 1.8 }], ["nextLevelHoop", "steel", { at: [-23.6, 14] }], ["nextLevelHoop", "steel", { at: [23.6, 14] }]],
    },
    giselle: {
      ...FACES.giselle, hair: { style: "nextLevelGiselleHair", color: "nextLevelPlum" }, eye: "#7b5548", lip: "#c4757c", mouth: "giselleD",
      x: 1, tilt: -6, lean: 2, pose: ["loose", "loose"], cheer: ["nextLevelChin", "cross"],
      arms: { sleeve: "nextLevelIndigo", from: 0.28, to: 0.88, puff: 1.1, shiny: true, bands: [[0.29, "nextLevelHem", 0.02]] },
      extra: [["drop", "gold", { len: 9, at: [23.4, 10] }]],
      wear: [["panel", "nextLevelIndigo", { pts: [[-14, 5], [-6, 0], [6, 0], [14, 5], [13, 21], [0, 22], [-13, 21]] }], ["panel", "porcelain", { sharp: true, pts: [[-4, -1], [4, -1], [0, 5]] }], ["nextLevelLace", "nextLevelPetal", { at: [0, 13.4] }], ["panel", "black", { pts: WAIST(26) }], ["line", "steel", { pts: [[-13, 27], [0, 28], [13, 27]], w: 0.9 }]],
      over: [["panel", "nextLevelIndigo", { sharp: true, tone: LIGHT, pts: [[-4, -2], [-11, 1], [-10, 7], [-2, 5]] }], ["panel", "nextLevelIndigo", { sharp: true, tone: LIGHT, pts: [[4, -2], [11, 1], [10, 7], [2, 5]] }]],
    },
    winter: {
      ...FACES.winter, hair: { style: "nextLevelWinterHair", color: "nextLevelRaven" }, eye: "#5f7fa8", lip: "#a85a6c", mouth: "winterD",
      x: 5, tilt: -7, lean: 3, pose: ["loose", "hip"], cheer: ["nextLevelProp", "cross"],
      arms: { sleeve: "nextLevelPetal", from: 0.12, to: 0.46, puff: 2 }, armL: { bands: [[0.84, "steel", 0.06]] },
      wear: [["panel", "nextLevelIndigo", { pts: [[-13, 7], [-9, 1], [-5, 1], [0, 10], [5, 1], [9, 1], [13, 7], [12.6, 17], [0, 19], [-12.6, 17]] }], ["line", "steel", { pts: [[-6, 1], [0, 11], [6, 1]], w: 1.1, tone: LIGHT }], ["line", "black", { pts: [[-5.4, 0], [0, 2.6], [5.4, 0]], w: 1.4, tone: SHADE }], ["panel", "nextLevelTiedye", { pts: WAIST(26) }], ["line", "steel", { pts: [[-13, 27], [0, 28], [13, 27]], w: 0.9 }]],
      extra: [["nextLevelDip", "nextLevelLilac", { was: "nextLevelRaven" }], ["nextLevelBand", "steel", { pts: [[-16.6, -33.6], [-14.6, -27.6]], w: 2.2 }], ["drop", "steel", { len: 11, at: [21.6, 11] }]],
    },
    ningning: {
      ...FACES.ningning, hair: { style: "nextLevelNingningHair", color: "nextLevelScarlet" }, eye: "#5d8492", lip: "#cf6a66", mouth: "ningningD", mole: [15.4, 14.4],
      x: -1, tilt: -5, lean: 2, pose: ["hip", "loose"], cheer: ["hip", "nextLevelCall"],
      armL: { sleeve: "nextLevelTiedye", from: 0.4, to: 0.9, puff: 0.6, bands: [[0.88, "steel", 0.05]] }, armR: { sleeve: "nextLevelPlain", to: 0.31, puff: 0.3, bands: [[0.33, "black", 0.035], [0.86, "leather", 0.07]] },
      wear: [["panel", "nextLevelIndigo", { pts: [[-13, 8], [-6, 7], [0, 10], [6, 7], [13, 8], [12.6, 20], [0, 21], [-12.6, 20]] }], ["panel", "black", { pts: [[-14, 14], [0, 16], [14, 14], [14, 20], [0, 21.4], [-14, 20]] }], ["line", "steel", { pts: [[0, 10], [0, 20]], w: 0.55 }], ["chain", "gold", { pts: [[-6, 0], [-3.4, 4.6], [0, 6], [3.4, 4.6], [6, 0]], w: 1.8 }], ["panel", "black", { pts: WAIST(27) }]],
      over: [["nextLevelPuff", "nextLevelIndigo", { at: [17, 9.2], q: 7.6 }]],
      extra: [["stud", "steel", { at: [23.4, 12] }]],
    },
  },
  savage: { // one clean colour each: blue, black, white, violet, all with heavy silver chain
    base: { skin: "porcelain", blush: "#e8909a", rim: "#b9b4ee", fx: "#c3b6ff", brow: "#241a1f" },
    karina: {
      ...FACES.karina, hair: { style: "savageKarinaHair", color: "savageWine" }, eye: "#7a5f63", lip: "#a85560", mouth: "karinaD", mole: [5, 20],
      x: -1, tilt: -5, lean: 3, pose: ["loose", "loose"], cheer: ["loose", "cross"],
      arms: { sleeve: "savageSky", from: 0.36, to: 0.92, puff: 0.6 },
      wear: [["panel", "savageSky", { pts: SHIFT }], ["panel", "black", { pts: [[-13, 20.4], [0, 21.4], [13, 20.4], [13, 24], [0, 25], [-13, 24]] }], ["line", "steel", { pts: [[-1.6, 22.8], [2, 22.8]], w: 1.4 }], ["savageChain", "steel", { pts: [[-6, -0.4], [-4, 5], [0, 8.6], [4, 5], [6, -0.4]], links: [0.3, 0.7] }], ["panel", "steel", { sharp: true, tone: LIGHT, pts: [[-2.4, 9], [2.6, 9], [2.6, 14], [-2.4, 14]] }]],
      extra: [["ear", "porcelain"], ["savageHoop", "steel", { at: [24.4, 13] }]],
    },
    giselle: {
      ...FACES.giselle, hair: { style: "savageGiselleHair", color: "savageNight" }, eye: "#7b5a44", lip: "#b0706a", mouth: "giselleD", skin: "honey", blush: "#e58a72", rim: "#5b7cf5",
      x: -2, tilt: -8, lean: 3, pose: ["hip", "loose"], cheer: ["savageClaw", "hip"],
      arms: { sleeve: "savageTee", to: 0.37, puff: 1.2, shiny: true, bands: [[0.33, "red", 0.05]] },
      wear: [["panel", "savageNight", { pts: WAIST(25) }], ["panel", "savageNight", { pts: [[-14, 4], [-6, 0], [6, 0], [14, 4], [12.6, 11], [11.4, 18], [0, 19.4], [-11.4, 18], [-12.6, 11]] }], ["line", "midnight", { pts: [[-3, 6], [-5, 8.6], [-5.6, 12.6]], w: 1.2 }], ["line", "midnight", { pts: [[-3.4, 6.6], [-4.6, 8.4]], w: 0.7, tone: SHINE }], ["line", "gold", { pts: [[-8, 26], [-6, 36]] }], ["line", "gold", { pts: [[8, 26], [6, 36]] }]],
      extra: [["savageGems", "savageNight", { at: [[13, 14.6], [16, 13]] }]],
    },
    winter: {
      ...FACES.winter, hair: { style: "savageWinterHair", color: "jet" }, eye: "#5f7486", lip: "#cf7a80", mouth: "winterD", flush: 0.6,
      x: 0, tilt: 6, lean: -2, pose: ["loose", "loose"], cheer: ["savageChin", "savageChin"],
      arms: { glove: "savagePale" }, armL: { sleeve: "savageWhite", to: 0.86, puff: 0.6, bands: [[0.87, "steel", 0.07]] }, armR: { sleeve: "savageWhite", from: 0.42, to: 0.86, puff: 0.8 },
      wear: [["panel", "savageWhite", { pts: [[-14, 4], [-9, 1.4], [-6, 6], [0, 9.6], [7, 11], [13, 11.6], [11.4, 20], [13, 40], [-13, 40], [-11.4, 20], [-13, 11]] }], ["savageChain", "steel", { pts: [[-6.6, 0], [-4, 4.4], [0, 6], [4, 4.4], [6.6, 0]], w: 1.4, hi: BASE, lo: DEEP, link: LIGHT, links: [0.3, 0.7] }]],
      extra: [["savageKnot", "jet", { at: [28.6, 7] }], ["drop", "steel", { len: 8, at: [22.6, 9] }]],
    },
    ningning: {
      ...FACES.ningning, hair: { style: "savageNingningHair", color: "savageCopper" }, eye: "#6e6a86", lip: "#b03a50", mouth: "ningningD", mole: [15.4, 14.4], brow: "#5b2f22",
      x: 1, tilt: -7, lean: 2, pose: ["loose", "hip"], cheer: ["savageCheek", "foldLow"],
      arms: { glove: "savagePale", sleeve: "savageLilac", to: 0.36, puff: 1.2, bands: [[0.71, "savageLilac", 0.21]] },
      wear: [["panel", "savageLilac", { pts: SHIFT }], ["panel", "porcelain", { sharp: true, pts: [[-7.4, -1], [7.4, -1], [2, 13], [-2, 13]] }], ["line", "savageLilac", { pts: [[-11, 20], [11, 20]], tone: SHADE }], ["savageChain", "steel", { pts: [[-5.6, -0.4], [-3.6, 4], [0, 6.6], [3.6, 4], [5.6, -0.4]], links: [0.3, 0.7] }], ["panel", "steel", { sharp: true, tone: LIGHT, pts: [[-1.5, 7.6], [1.5, 7.6], [1.5, 11.6], [-1.5, 11.6]] }]],
      extra: [["ear", "porcelain"], ["savageHoop", "steel", { at: [24.4, 13] }]],
    },
  },
  girls: { // warm studio light, black and silver against mauve, tweed and khaki
    base: { skin: "honey", blush: "#ee9580", rim: "#c9b6d8", fx: "#cdb8ff", brow: "#2b1f20" },
    karina: {
      ...FACES.karina, hair: { style: "girlsKarinaHair", color: "girlsViolet" }, eye: "#6d7486", lip: "#cf6f5e", mouth: "karinaD", mole: [5, 20],
      x: -5, tilt: -3, lean: 2, pose: ["loose", "loose"], cheer: ["girlsWave", "waist"],
      armR: { bands: [[0.84, "steel", 0.06]] },
      wear: [["panel", "girlsMauve", { pts: SHIFT }], ["line", "girlsMauve", { pts: [[11, 7], [2, 9], [-11, 14]], w: 1.4 }], ["line", "girlsMauve", { pts: [[11, 15], [2, 19], [-11, 20]], w: 1.2 }], ["panel", "black", { pts: WAIST(25) }], ["line", "steel", { pts: [[-7, 0], [-4, 3.6], [0, 5], [4, 3.6], [7, 0]], w: 2, tone: DEEP }], ["line", "steel", { pts: [[-7, 0], [-4, 3.2], [0, 4.6], [4, 3.2], [7, 0]], w: 1.1, tone: LIGHT }]],
      extra: [["drop", "steel", { len: 6, at: [23, 10] }], ["girlsTie", "steel"]],
    },
    giselle: {
      ...FACES.giselle, hair: { style: "girlsGiselleHair", color: "girlsAuburn", tips: "cocoa" }, eye: "#5b7fa0", lip: "#c46a62", mouth: "giselleD",
      x: -1, tilt: -6, lean: 3, pose: ["loose", "girlsHip"], cheer: ["girlsLips", "girlsUnder"],
      arms: { sleeve: "black", puff: 0.7, to: 0.86, edge: LIGHT },
      wear: [["panel", "black", { pts: SHIFT }], ["panel", "honey", { sharp: true, pts: [[-6, -1], [6, -1], [0, 10]] }], ["line", "steel", { pts: [[0, 10], [0, 24]], w: 0.6 }], ["girlsCheck", "girlsTweed", { pts: [[-12, 24], [12, 24], [16, 46], [-16, 46]] }], ["line", "leather", { pts: [[-6, 0.6], [0, 2.4], [6, 0.6]], w: 1.4, tone: SHADE }]],
      extra: [["girlsHeadpiece", "leather"]],
    },
    winter: {
      ...FACES.winter, hair: { style: "girlsWinterHair", color: "girlsAsh" }, eye: "#6f8f86", lip: "#c57a68", mouth: "winterD", flush: 0.55, brow: "#5d4a3e",
      ...WINTER_STANCE, tilt: -6, pose: ["loose", "loose"], cheer: ["girlsLock", "hip"],
      arms: { bands: [[0.36, "leather", 0.06]] },
      wear: [["panel", "leather", { pts: [[-12.6, 9], [-6, 7], [0, 11], [6, 7], [12.6, 9], [12, 20], [14, 46], [-14, 46], [-12, 20]] }], ["line", "leather", { pts: [[-9, 1], [-9, 9]], w: 1.2, tone: BASE }], ["line", "leather", { pts: [[9, 1], [9, 9]], w: 1.2, tone: BASE }], ["line", "steel", { pts: [[-11, 21], [0, 22.6], [11, 21]], w: 0.8, tone: BASE }], ["line", "leather", { pts: [[-6, 0], [0, 1.6], [6, 0]], w: 1.4, tone: SHADE }], ["line", "steel", { pts: [[-6, 2.4], [0, 4.4], [6, 2.4]], w: 0.7, tone: BASE }], ["line", "leather", { pts: [[0, 5.6], [0, 10]], w: 1, tone: DEEP }]],
      extra: [["ear", "honey"], ["stud", "steel", { at: [24, 12] }], ["girlsSheen", "girlsAsh", { side: -1, tag: "hair", at: 33, len: 10, inset: 2, tone: LIGHT }], ["girlsSheen", "girlsAsh", { side: 1, tag: "hairback", at: 33, len: 10, inset: 4, tone: BASE }]],
    },
    ningning: {
      ...FACES.ningning, hair: { style: "girlsNingningHair", color: "girlsRose" }, eye: "#4b78b8", lip: "#d06f60", mouth: "ningningD", brow: "#6b3d30", mole: [15.4, 14.4],
      x: -6, tilt: 6, lean: -3, pose: ["loose", "girlsRest"], cheer: ["girlsBack", "girlsBack"],
      armR: { sleeve: "leather", from: 0.52, to: 0.92, puff: 0.4, glove: "girlsGlove", bands: [[0.9, "girlsCuff", 0.05]], shiny: true, edge: LIGHT },
      wear: [["panel", "girlsKhaki", { pts: WAIST(23) }], ["panel", "leather", { sharp: true, pts: [[-12, 7], [12, 7], [11, 21], [10, 25], [0, 30], [-10, 25], [-11, 21]] }], ["line", "leather", { pts: [[-9, 1], [-9, 8]], w: 1.2, tone: BASE }], ["panel", "leather", { sharp: true, pts: [[2, 0], [10, 1], [11, 8], [5, 8]] }], ["line", "steel", { pts: [[0, 8], [0, 29]], w: 0.6 }], ["line", "cloud", { pts: [[4, 11], [9.6, 11.6]], w: 0.9 }], ["line", "leather", { pts: [[-6, 0], [0, 1.4], [6, 0]], w: 1.4, tone: SHADE }], ["line", "steel", { pts: [[-6, 2], [0, 5], [6, 2]], w: 0.7, tone: BASE }]],
      extra: [["girlsClip", "steel"]],
    },
  },
  "my-world": { // sunny honey skin, white track jackets, pink and royal blue
    base: { skin: "honey", blush: "#f08d86", rim: "#ffe3b8", fx: "#ffd2de", brow: "#2a1e1e" },
    karina: {
      ...FACES.karina, hair: { style: "myWorldKarinaHair", color: "myWorldBlonde" }, eye: "#5f7f8c", lip: "#d8606c", mouth: "karinaD", brow: "#6b4a34", mole: [5, 20],
      x: -1, tilt: -6, lean: 2, pose: ["loose", "closeHip"], cheer: ["waist", "waist"],
      arms: myWorldSleeve,
      wear: [["panel", "black", { pts: [[-14, 3], [-6, 0], [0, 1], [6, 0], [14, 3], [13, 19], [0, 20], [-13, 19]] }], ["myWorldPrint", "myWorldWhite", { at: [0, 11], rows: ["#...#.###", "#.#.#.#..", "#.#.#.##.", "#####.#..", ".#.#..###"] }], ["panel", "myWorldPink", { pts: WAIST(25) }], ...myWorldJacket(7.6)],
      extra: [["myWorldBand", "myWorldPink"], ["stud", "cloud", { at: [21.6, 13] }]],
    },
    giselle: {
      ...FACES.giselle, hair: { style: "myWorldGiselleHair", color: "myWorldRaven" }, eye: "#7a6a58", lip: "#c4626c", mouth: "giselleD", brow: "#1b1519",
      x: 2, tilt: -6, lean: 2, pose: ["loose", "loose"], cheer: ["myWorldGlasses", "loose"],
      armL: myWorldSleeve, armR: { sleeve: "myWorldNavy", to: 0.5, puff: 0.9, edge: LIGHT, bands: [[0.27, "myWorldWhite", 0.035], [0.42, "myWorldWhite", 0.035]] },
      wear: [["panel", "myWorldNavy", { pts: SHIFT }], ["panel", "myWorldSky", { sharp: true, pts: [[-5, -1], [5, -1], [0, 7]] }], ["panel", "honey", { sharp: true, pts: [[-3.6, -2], [3.6, -2], [0, 4]] }], ["panel", "gold", { sharp: true, tone: LIGHT, pts: [[3, 11], [8, 11], [8, 15], [5.5, 18], [3, 15]] }]],
      extra: [["myWorldStreak", "myWorldLilac", { pts: [[21, -8], [23.6, 4], [23, 18], [22, 34]], w: [0.6, 1.4, 1.6, 0.4] }], ["myWorldStreak", "myWorldLilac", { pts: [[-22, 6], [-22, 20], [-22, 40]], w: [0.4, 1.6, 1.6] }], ["myWorldGlasses", "black"]],
    },
    winter: {
      ...FACES.winter, hair: { style: "myWorldWinterHair", color: "jet" }, eye: "#5a7f8a", lip: "#d3696e", mouth: "winterD",
      ...WINTER_STANCE, tilt: -8, cheer: ["myWorldPalm", "hip"],
      arms: myWorldSleeve,
      wear: [["panel", "myWorldPink", { pts: TUBE_TOP }], ["panel", "graphite", { pts: WAIST(26) }], ["line", "graphite", { w: 0.6, tone: SHINE, pts: [[-14, 30], [14, 30]] }], ...[-6, -1.6, 8].map((x) => ["line", "graphite", { w: 0.5, pts: [[x, 27.6], [x * 1.1, 42]] }]), ...myWorldJacket(8.4), ["panel", "black", { free: true, sharp: true, pts: [[-3.4, 2], [1, 3], [-1.6, 17.6], [-7, 15.6]] }], ["panel", "black", { free: true, sharp: true, pts: [[-1, 3], [3.6, 3], [6.4, 33], [1, 33]] }], ["panel", "black", { free: true, pts: [[-7, -4], [7, -4], [7.4, 1.6], [0, 4.6], [-7.4, 1.6]] }]],
    },
    ningning: {
      ...FACES.ningning, hair: { style: "myWorldNingningHair", color: "espresso" }, eye: "#6a5a44", lip: "#cf7568", mouth: "ningningD", mole: [15.4, 14.4],
      x: 2, tilt: -4, lean: 2, pose: ["loose", "closeHip"], cheer: ["myWorldLapel", "closeHip"],
      arms: myWorldSleeve,
      wear: [["panel", "cloud", { pts: TUBE_TOP }], ["myWorldPrint", "cobalt", { at: [0, 14.6], rows: [".###..###.", "##.####.##", "##.####.##", ".####.###.", "...####.##", "##.####.##", ".###..###."], tone: BASE }], ["line", "gold", { w: 0.55, tone: BASE, pts: [[-5, 0.6], [-2.6, 3.6], [0, 4.8], [2.6, 3.6], [5, 0.6]] }], ["line", "gold", { w: 0.6, tone: LIGHT, pts: [[0, 5.4], [0, 6]] }], ["panel", "myWorldJean", { pts: WAIST(25) }], ...myWorldJacket(8.6)],
      over: [["panel", "myWorldWhite", { free: true, sharp: true, tone: LIGHT, pts: [[-5, -5], [-13, -3], [-16, 2], [-8.6, 10], [-6, 3]] }], ["panel", "myWorldWhite", { free: true, sharp: true, tone: LIGHT, pts: [[5, -5], [13, -3], [16, 2], [8.6, 10], [6, 3]] }]],
      extra: [["myWorldClip", "cobalt"], ["stud", "gold", { at: [23, 12] }]],
    },
  },
  drama: { // night-lit skin, black leather and jersey, two blues of denim, silver
    base: { skin: "porcelain", blush: "#e08a92", rim: "#7fa8ff", fx: "#a9c8ff", brow: "#1a171d" },
    karina: {
      ...FACES.karina, hair: { style: "dramaKarinaHair", color: "dramaIndigo" }, eye: "#4a6fb4", lip: "#b4666a", mouth: "karinaD", mole: [5, 20],
      x: 0, by: 1, tilt: 4, lean: -3, pose: ["hip", "loose"], sing: "hip", cheer: ["hip", "dramaFan"],
      arms: { sleeve: "dramaPatent", puff: 0.7, to: 0.86, shiny: true, edge: LIGHT },
      wear: [
        ["panel", "cobalt", { pts: WAIST(26.4) }], ["line", "black", { pts: [[-10.6, 25.6], [0, 26.6], [10.6, 25.6]], w: 1.4, tone: SHADE }], ["panel", "steel", { sharp: true, tone: SHINE, pts: [[-2.5, 25], [2.5, 25], [2.5, 28.4], [-2.5, 28.4]] }],
        ["panel", "dramaKnit", { pts: [[-13, 9], [-6, 7.6], [0, 10], [6, 7.6], [13, 9], [12, 17], [6, 18.4], [0, 21.6], [-6, 18.4], [-12, 17]] }], ["line", "steel", { pts: [[0, 11], [0, 19]], w: 0.7, tone: BASE }],
        ["line", "black", { pts: [[-5, 1.4], [0, 3], [5, 1.4]], w: 1.4, tone: DEEP }], ["panel", "steel", { tone: SHINE, pts: [[-1.6, 3], [1.6, 3], [1.6, 6], [-1.6, 6]] }],
      ],
      over: [["panel", "dramaPatent", { sharp: true, pts: [[-6, 0], [-14, 3], [-14, 13], [-11, 13], [-8.6, 7]] }], ["panel", "dramaPatent", { sharp: true, pts: [[6, 0], [14, 3], [14, 13], [11, 13], [8.6, 7]] }]],
      extra: [["ear", "porcelain"], ["dramaCuff", "steel"]],
    },
    giselle: {
      ...FACES.giselle, hair: { style: "dramaGiselleHair", color: "dramaRaven" }, eye: "#7a6a5c", lip: "#a8696a", mouth: "giselleD",
      x: 6, tilt: -8, lean: 3, pose: ["loose", "loose"], by: 1, cheer: ["raise", "waist"],
      wear: [
        ["panel", "dramaPatent", { pts: WAIST(24) }], ["panel", "dramaKnit", { pts: [[-4, 3], [-7, 1], [-9.6, 8], [-13, 14], [-11, 21], [-11, 24.6], [0, 26.6], [11, 24.6], [11, 21], [13, 14], [9.6, 8], [7, 1], [4, 3], [0, 5]] }],
        ["line", "steel", { pts: [[-5, 1], [0, 2.4], [5, 1]], w: 0.7, tone: SHADE }], ["line", "steel", { pts: [[-6, 3], [0, 5.4], [6, 3]], w: 0.7, tone: BASE }], ["panel", "steel", { sharp: true, tone: SHINE, pts: [[-1.5, 5], [1.5, 5], [1.5, 8], [-1.5, 8]] }],
        ["panel", "steel", { sharp: true, tone: SHINE, pts: [[-5, 10], [-2, 9], [-3, 12], [-5, 15], [-6, 13]] }],
      ],
      extra: [["dramaMelt", "espresso", { hair: "dramaRaven", from: 34, to: 48, side: 0.5 }], ["drop", "steel", { len: 10, at: [21, 13] }]],
    },
    winter: {
      ...FACES.winter, hair: { style: "dramaWinterHair", color: "dramaRoot" }, eye: "#5b8fb8", lip: "#a34d58", mouth: "winterD", brow: "#3a2226",
      ...WINTER_STANCE, by: 1, cheer: ["dramaChin", "hip"],
      arms: { sleeve: "dramaKnit", puff: 0.3, to: 0.86, edge: LIGHT },
      wear: [
        ["panel", "dramaSky", { pts: WAIST(25) }],
        ["panel", "dramaKnit", { pts: [[-5, -5], [5, -5], [6, 1], [13, 4], [12.6, 11], [8.4, 16], [4, 26], [-4, 26], [-8.4, 16], [-12.6, 11], [-13, 4], [-6, 1]] }],
        ["line", "dramaKnit", { pts: [[-4.6, 3], [0, 4.2], [4.6, 3]], w: 0.7 }],
        ["line", "black", { pts: [[-10.6, 25.4], [0, 26.4], [10.6, 25.4]], w: 1.4, tone: SHADE }], ["panel", "steel", { sharp: true, tone: LIGHT, pts: [[-2.5, 25], [2.5, 25], [2.5, 28.4], [-2.5, 28.4]] }],
      ],
      extra: [["dramaMelt", "dramaWine", { hair: "dramaRoot", from: -8, to: 24 }], ["dramaPin", "steel", { at: [2, 19.6] }]],
    },
    ningning: {
      ...FACES.ningning, hair: { style: "dramaNingningHair", color: "dramaCoal" }, eye: "#3f86c8", lip: "#b8736c", mouth: "ningningD",
      x: 0, by: 1, tilt: 6, lean: -2, pose: ["dramaJacket", "dramaJacket"], cheer: ["dramaOpen", "dramaOpen"],
      arms: { sleeve: "dramaPatent", from: 0.42, puff: 2.7, to: 0.9, shiny: true, edge: LIGHT },
      wear: [
        ["panel", "dramaPatent", { pts: WAIST(26) }], ["panel", "dramaKnit", { pts: TUBE_TOP }], ["line", "dramaKnit", { pts: [[-10.4, 22.4], [0, 23.4], [10.4, 22.4]], w: 0.9, tone: SHADE }],
        ["panel", "steel", { sharp: true, tone: SHINE, pts: [[-1.5, 17], [1.5, 17], [1.5, 21], [-1.5, 21]] }],
      ],
      over: [["dramaCollar", "dramaPatent"]],
    },
  },
  armageddon: { // cold pale skin, frosted hair, satin black, silver
    base: { skin: "porcelain", blush: "#e39097", rim: "#9fb4d2", fx: "#cfe6e4", brow: "#5b4a3c" },
    karina: {
      ...FACES.karina, hair: { style: "armageddonKarinaHair", color: "armageddonAsh" }, eye: "#6d6a62", lip: "#b06a6c", mouth: "karinaD", mole: [5, 20],
      keepArms: true, // the owner likes this idle as it is
      x: -1, tilt: -6, lean: 3, pose: ["loose", "hip"], cheer: ["swing", "armageddonLapel"],
      arms: { sleeve: "leather", from: 0.3, puff: 2.2, to: 0.88, shiny: true, edge: LIGHT },
      under: [["panel", "leather", { free: true, tone: DEEP, pts: [[-17, 12], [0, 16], [17, 12], [13, 25], [-13, 25]] }]],
      wear: [["panel", "leather", { pts: WAIST(25) }], ["panel", "armageddonCorset", { pts: [[-13, 9], [-6, 7], [0, 9.6], [6, 7], [13, 9], [12, 24], [0, 25.6], [-12, 24]] }], ["line", "armageddonCorset", { pts: [[-12, 10], [-6, 8.4], [0, 11], [6, 8.4], [12, 10]], w: 0.8 }], ["line", "steel", { pts: [[-4, 14], [4, 21]], w: 0.8 }], ["line", "steel", { pts: [[4, 14], [-4, 21]], w: 0.8 }]],
      over: [["panel", "leather", { free: true, sharp: true, tone: LIGHT, pts: [[-21, 9], [-16, 8], [-11, 14], [-10, 21], [-14, 18], [-21, 15]] }], ["panel", "leather", { free: true, sharp: true, tone: LIGHT, pts: [[21, 9], [16, 8], [11, 14], [10, 21], [14, 18], [21, 15]] }]],
    },
    giselle: {
      ...FACES.giselle, hair: { style: "armageddonGiselleHair", color: "armageddonLime" }, eye: "#6f8f86", lip: "#b8706c", mouth: "giselleD",
      x: -2, tilt: -6, lean: 2, pose: ["loose", "loose"], cheer: ["cross", "swing"],
      arms: { sleeve: "armageddonMocha", puff: 1.2, to: 0.9 },
      wear: [["panel", "black", { pts: [[-10, 2], [-5.4, 5], [-3, 8], [0, 9], [3, 8], [5.4, 5], [10, 2], [12, 9], [11, 21], [12, 28], [-12, 28], [-11, 21], [-12, 9]] }], ["panel", "leather", { pts: WAIST(26) }], ["line", "steel", { pts: [[-11, 26], [0, 27], [11, 26]], w: 0.8 }], ["panel", "armageddonMocha", { sharp: true, pts: [[-15, 0], [-7, 0], [-5, 12], [-5.4, 24], [-15, 24]] }], ["panel", "armageddonMocha", { sharp: true, pts: [[15, 0], [7, 0], [5, 12], [5.4, 24], [15, 24]] }]],
      over: [["panel", "armageddonMocha", { sharp: true, tone: LIGHT, pts: [[-6, -1], [-12.6, 2], [-9.6, 7.6], [-5.6, 9]] }], ["line", "steel", { pts: [[5, 10], [5.2, 24]], w: 0.55, tone: SHADE }], ["panel", "armageddonMocha", { sharp: true, tone: LIGHT, pts: [[6, -1], [12.6, 2], [9.6, 7.6], [5.6, 9]] }]],
      extra: [["armageddonDip", "armageddonMint", { of: "armageddonLime", from: 32, span: 18 }]],
    },
    winter: {
      ...FACES.winter, hair: { style: "armageddonWinterHair", color: "armageddonSilver" }, eye: "#7d86ad", lip: "#c47c7c", mouth: "winterD", brow: "#7c7b78",
      ...WINTER_STANCE, x: 0, tilt: -6, pose: ["loose", "loose"], cheer: ["armageddonHood", "loose"],
      arms: { sleeve: "armageddonBomber", puff: 1.4, to: 0.88, shiny: true, edge: LIGHT },
      wear: [["panel", "armageddonBomber", { pts: WAIST(26) }], ["panel", "black", { pts: SHIFT }], ["panel", "armageddonCorset", { pts: [[-13, 14], [-5, 11], [0, 14], [5, 11], [13, 14], [11, 25.6], [0, 27], [-11, 25.6]] }], ["line", "steel", { pts: [[0, 14], [0, 26]], w: 0.9, tone: SHINE }], ["panel", "armageddonBomber", { sharp: true, pts: [[-15, 0], [-7, 0], [-6, 10], [-8, 20], [-15, 20]] }], ["panel", "armageddonBomber", { sharp: true, pts: [[15, 0], [7, 0], [6, 10], [8, 20], [15, 20]] }]],
      extra: [["armageddonDip", "armageddonGreen", { of: "armageddonSilver", from: 13, span: 11 }], ["armageddonHood", "armageddonHoodie"]],
    },
    ningning: {
      ...FACES.ningning, hair: { style: "armageddonNingningHair", color: "armageddonRaven" }, eye: "#5b8fb4", lip: "#a8646c", mouth: "ningningW", brow: "#15161c",
      idle: "shift", keepArms: true, // the owner's pick: the v1 arms with the shift idle
      x: 1, tilt: -5, lean: -2, pose: ["loose", "hip"], cheer: ["loose", "raise"],
      armL: { bands: [[0.84, "steel", 0.07]] }, armR: { bands: [[0.24, "steel", 0.03], [0.42, "steel", 0.03], [0.62, "steel", 0.03], [0.84, "steel", 0.06]] },
      wear: [["panel", "black", { pts: [[-5, -1], [-9, 1], [-15, 4], [-14, 16], [-9, 19], [0, 19], [13, 16], [12, 8], [8, 1], [5, -1], [0, 1]] }], ["line", "steel", { pts: [[-10, 11], [2, 10.4], [13, 5]], w: 1 }], ["line", "steel", { pts: [[-5, 0], [0, 5], [5, 0]], w: 0.8 }], ["panel", "black", { pts: WAIST(25.6) }], ["line", "steel", { pts: [[-12, 26.6], [0, 28], [12, 26.6]], w: 0.55, tone: SHADE }], ["line", "steel", { pts: [[-7, 28], [1, 32], [10, 28]], w: 0.6 }]],
      extra: [["drop", "steel", { len: 8, at: [20.4, 13] }]],
    },
  },
  whiplash: { // pale skin, near-black irises, matte black with silver
    base: { skin: "porcelain", blush: "#e58d92", rim: "#a9bcd4", fx: "#dfe8f2", brow: "#1d1719" },
    karina: {
      ...FACES.karina, hair: { style: "karinaWhiplash", color: "espresso" }, eye: "#4d7470", lip: "#86484c", mouth: "karinaW", mole: [5, 20],
      idle: "shift", keepArms: true, // the owner's pick: the v1 arms with the shift idle
      x: -5, tilt: 1, lean: 2, pose: ["down", "hip"], cheer: ["swing", "waist"],
      armL: { glove: "black", bands: [[0.84, "steel", 0.08]] }, armR: { sleeve: "black", to: 0.42, puff: 1.2, glove: "black" },
      wear: [["panel", "black", { pts: SHIFT }], ["panel", "steel", { sharp: true, pts: [[-10, 1], [-5, 3], [0, 4], [5, 3], [11, 0], [11, 5], [7, 6], [4, 11], [1, 8], [-3, 10], [-5, 7], [-10, 7]] }], ["line", "steel", { pts: [[-11, 22], [11, 22]], w: 1 }]],
      extra: [["drop", "steel", { len: 9, at: [-20.4, 14] }], ["drop", "steel", { len: 9, at: [20.4, 14] }]],
    },
    giselle: {
      ...FACES.giselle, hair: { style: "giselleWhiplash", color: "coral", roots: "peach", tips: "peach" }, eye: "#6f705f", lip: "#a0666a", mouth: "giselleW",
      idle: "shift", keepArms: true, // the owner's pick: the v1 arms with the shift idle
      x: 6, tilt: -10, lean: 3, pose: ["hip", "down"], cheer: ["raise", "belly"],
      armL: { bands: [[0.7, "leather", 0.06], [0.84, "steel", 0.07]] }, armR: { bands: [[0.82, "steel", 0.08]] },
      wear: [["panel", "black", { pts: SHIFT }], ["panel", "black", { pts: [[-5.4, -4], [5.4, -4], [6.4, 1], [4, 3], [-4, 3], [-6.4, 1]] }], ["panel", "steel", { sharp: true, pts: [[-9, 2], [-5, 4], [0, 5], [5, 4], [9, 2], [9, 6], [4, 7.6], [0, 10], [-4, 8], [-9, 9]] }]],
    },
    winter: {
      ...FACES.winter, hair: { style: "winterWhiplash", color: "coal" }, eye: "#2f8489", lip: "#c87478", mouth: "winterW", blush: "#ec8a92", brow: "#7a4a3c",
      x: 0, by: 2, tilt: 8, lean: -4, calm: { ...WINTER_STANCE, pose: ["loose", "loose"], tilt: 8, headX: 0, arms: { sleeve: "leather", puff: 0.2, to: 0.9, shiny: true, edge: LIGHT } }, pose: ["behind", "down"], sing: "close", headX: -3, cheer: ["behind", "down"],
      arms: { sleeve: "leather", puff: 1, to: 0.9, shiny: true, edge: LIGHT },
      wear: [["panel", "leather", { pts: WAIST(27) }], ["line", "steel", { pts: [[-10.6, 24.4], [0, 25.6], [10.6, 24.4]], w: 0.8 }], ["panel", "leather", { pts: [[-14, 4], [-6, 0], [6, 0], [14, 4], [12.4, 11], [11, 17.6], [0, 18.8], [-11, 17.6], [-11.4, 11]] }], ["panel", "porcelain", { sharp: true, pts: [[-3.6, -1], [3.6, -1], [0, 8]] }]],
      over: [["panel", "leather", { sharp: true, tone: LIGHT, pts: [[-4, -1], [-12, 2], [-10, 7.6], [-3, 7]] }], ["panel", "leather", { sharp: true, tone: LIGHT, pts: [[4, -1], [12, 2], [10, 7.6], [3, 7]] }], ["line", "leather", { pts: [[-11, 16.4], [-8, 17.8], [-5, 16.8], [-2, 18.2], [1, 17], [4, 18.2], [7, 16.8], [11, 17]], w: 1.3 }]],
      extra: [["drop", "steel", { len: 11, at: [20, 18] }]],
    },
    ningning: {
      ...FACES.ningning, hair: { style: "ningningWhiplash", color: "jet" }, eye: "#448070", lip: "#b57e6c", mouth: "ningningW", mole: [15.4, 14.4],
      keepArms: true, // the owner likes this idle as it is
      x: 5, bx: -1, tilt: -8, lean: 2, pose: ["loose", "hip"], cheer: ["holdTail", "hip"],
      armL: { sleeve: "leather", to: 0.88, puff: 0.4, glove: "leather", shiny: true, bands: [[0.88, "steel", 0.04]] }, armR: { bands: [[0.36, "steel", 0.03], [0.5, "steel", 0.03]] },
      wear: [["panel", "black", { pts: [[-14, 3], [-6, 2], [0, 5], [9, 2], [12, 5], [13, 18], [0, 19.6], [-13, 18]] }], ["panel", "steel", { pts: [[-11, 9.6], [-4, 9], [2, 10], [8, 8.4], [11, 10], [10.4, 15], [4, 16], [-4, 16], [-10.6, 14.6]] }], ["panel", "leather", { pts: WAIST(26) }]],
      extra: [["visor", "leather", { dx: -2 }], ["plate", "steel"]],
    },
  },
  "dirty-work": { // fair warm skin, saturated colour, gold
    base: { skin: "honey", blush: "#f0987e", rim: "#d9b48c", fx: "#ffb3a0", brow: "#33241f" },
    karina: {
      ...FACES.karina, hair: { style: "karinaDirty", color: "midnight" }, eye: "#83736b", lip: "#cb7770", mouth: "karinaD",
      idle: "shift", keepArms: true, // the owner's pick: the v1 arms with the shift idle
      x: -1, tilt: -11, lean: 5, pose: ["down", "down"], cheer: ["down", "hip"],
      arms: { bands: [[0.86, "gold", 0.06]] },
      wear: [["panel", "aqua", { pts: TUBE_TOP }], ["line", "black", { pts: [[-13, 14.4], [0, 14.6], [13, 14.4]], w: 1.4, tone: BASE }], ["chain", "steel", { pts: [[-6, 0], [-4, 7], [0, 10], [4, 7], [6, 0]] }], ["panel", "black", { pts: WAIST(26) }], ["panel", "red", { pts: [[-14, 27], [0, 28.4], [14, 27], [14, 31.6], [0, 33], [-14, 31.6]] }]],
      over: [["fluff", "cloud", { at: [[-15, 11, 4.6], [-20, 14, 5], [-15.6, 17, 5], [-21.4, 20, 5], [-17, 24, 5], [15, 11, 4.6], [20, 14, 5], [15.6, 17, 5], [21.4, 20, 5], [17, 24, 5]] }]],
      extra: [["ear", "honey"], ["drop", "steel", { len: 9, at: [23.6, 11] }]],
    },
    giselle: {
      ...FACES.giselle, hair: { style: "giselleDirty", color: "orange" }, eye: "#3f7f80", lip: "#b57c70", mouth: "giselleD",
      idle: "shift", keepArms: true, // the owner's pick: the v1 arms with the shift idle
      x: -3, tilt: -8, lean: 3, pose: ["hip", "down"], cheer: ["holdHair", "cross"],
      armL: { bands: [[0.72, "leather", 0.07]] }, armR: { bands: [[0.8, "gold", 0.07]] },
      wear: [["panel", "black", { pts: SHIFT }], ["panel", "red", { sharp: true, pts: [[-7.6, -1], [7.6, -1], [5.4, 7], [0, 16], [-5.4, 7]] }], ["panel", "honey", { sharp: true, pts: [[-5, -1], [5, -1], [0, 11]] }], ["chain", "gold", { pts: [[-6, 0], [0, 7], [6, 0]] }], ["panel", "gold", { sharp: true, tone: LIGHT, pts: [[-3.6, 9], [3.6, 9], [3.6, 18], [-3.6, 18]] }]],
    },
    winter: {
      ...FACES.winter, hair: { style: "winterDirty", color: "cocoa" }, eye: "#4788a6", lip: "#c08377", mouth: "winterD", flush: 0.55,
      keepArms: true, // the owner likes this idle as it is
      ...WINTER_STANCE, cheer: ["away", "away"],
      arms: { sleeve: "denim", from: 0.36, puff: 1.7, to: 0.88, shiny: true },
      wear: [["panel", "cobalt", { pts: [[-13, 7], [-9, 1], [-6, 5], [0, 8], [6, 5], [9, 1], [12, 7], [13, 18], [0, 19.4], [-13, 18]] }], ["chain", "gold", { pts: [[-7, 0], [-4, 6], [0, 9], [4, 6], [7, 0]], w: 2.4 }], ["panel", "denim", { pts: WAIST(28) }]],
      under: [["panel", "denim", { free: true, tone: DEEP, pts: [[-17, 12], [0, 16], [17, 12], [13, 25], [-13, 25]] }]],
      over: [["panel", "denim", { free: true, sharp: true, tone: LIGHT, pts: [[-21, 9], [-16, 8], [-11, 14], [-10, 21], [-14, 18], [-21, 15]] }], ["panel", "denim", { free: true, sharp: true, tone: LIGHT, pts: [[21, 9], [16, 8], [11, 14], [10, 21], [14, 18], [21, 15]] }]],
      extra: [["ear", "honey"], ["stud", "gold", { at: [24, 12.4] }]],
    },
    ningning: {
      ...FACES.ningning, hair: { style: "ningningDirty", color: "midnight" }, eye: "#457cc4", lip: "#c58a7a", mouth: "ningningD", brow: "#171316",
      idle: "shift", keepArms: true, // the owner's pick: the v1 arms with the shift idle
      x: 1, tilt: 3, lean: -2, pose: ["down", "hip"], cheer: ["foldLow", "foldHigh"],
      arms: { bands: [[0.84, "gold", 0.05]] },
      wear: [["panel", "fur", { pts: WAIST(29) }], ["panel", "red", { pts: [[-5, -2], [-9, 2], [-11, 8], [-13, 14], [-11.6, 23], [0, 24.4], [11.6, 23], [13, 14], [11, 8], [9, 2], [5, -2], [0, -1]] }], ["panel", "red", { pts: [[-5.4, -5], [5.4, -5], [7, 0], [4, 2.6], [-4, 2.6], [-7, 0]] }], ["line", "red", { pts: [[-3.4, 15], [-3.4, 7], [3.4, 15], [3.4, 7]], w: 1, tone: DEEP }]],
    },
  },
  "rich-man": { // rock-star glamour: one loud coat each, chrome and studs
    base: { skin: "honey", blush: "#ee8f86", rim: "#c9b6d8", fx: "#ff9fd8", brow: "#241a1c" },
    karina: {
      ...FACES.karina, hair: { style: "richManKarinaHair", color: "espresso" }, eye: "#3f9cba", lip: "#cf7f83", mouth: "karinaW", skin: "porcelain", blush: "#d98bb4",
      x: 0, tilt: 7, lean: -3, pose: ["loose", "hip"], cheer: ["hip", "hip"],
      arms: { sleeve: "richManGloss", from: 0.3, to: 0.92, puff: 1.7, shiny: true, edge: LIGHT },
      under: [["panel", "richManGloss", { free: true, tone: DEEP, pts: [[-19, 12], [0, 15], [19, 12], [19, 28], [-19, 28]] }]],
      wear: [["panel", "black", { pts: [[-12, 8], [-6, 6.4], [0, 8.6], [6, 6.4], [12, 8], [10.6, 14], [8.8, 20], [10.4, 24], [0, 25], [-10.4, 24], [-8.8, 20], [-10.6, 14]] }], ["panel", "black", { pts: WAIST(28) }], ["panel", "richManNavy", { sharp: true, free: true, tone: BASE, pts: [[-2.6, 5], [2.6, 5], [2, 8.6], [3.4, 24], [0, 28], [-3.4, 24], [-2, 8.6]] }], ["richManSpots", "steel", { at: [[0, 12, 0.7], [0, 16, 0.7], [0, 20, 0.7]] }]],
      over: [["panel", "richManCollar", { free: true, sharp: true, tone: BASE, pts: [[-22, 9], [-16, 7], [-12, 13], [-12, 20], [-15, 17], [-22, 14]] }], ["panel", "richManCollar", { free: true, sharp: true, tone: BASE, pts: [[22, 9], [16, 7], [12, 13], [12, 20], [15, 17], [22, 14]] }]],
      extra: [["stud", "aqua", { at: [-21.6, 16] }]],
    },
    giselle: {
      ...FACES.giselle, hair: { style: "richManGiselleHair", color: "richManUmber" }, eye: "#7f8c7c", lip: "#c4583f", mouth: "giselleD", blush: "#ec7f66",
      keepArms: true, // the owner likes this idle as it is
      x: 0, tilt: -4, lean: 2, pose: ["loose", "loose"], cheer: ["richManSpecs", "hip"],
      arms: { sleeve: "richManSnow", from: 0.26, to: 0.9, puff: 4 },
      under: [["fluff", "richManFrost", { at: [-1, 1].flatMap((s) => [[s * 15, 18, 6], [s * 21, 20, 4.4], [s * 14, 26, 7], [s * 22.4, 26, 4], [s * 14, 34, 8], [s * 23.4, 32, 4.4]]) }], ["richManSpots", "black", { block: true, at: [-1, 1].flatMap((s) => [[s * 21, 23.4], [s * 17.4, 27.6], [s * 22, 30.6]]) }], ["richManSleeveDots", "black", { fur: "richManSnow", at: [[0.4, -0.3], [0.52, 0.5], [0.62, -0.4], [0.72, 0.4], [0.84, -0.1]] }]],
      wear: [["panel", "graphite", { pts: [[-9, 6], [-4, 3], [4, 3], [9, 6], [12, 12], [12, 19], [0, 21], [-12, 19], [-12, 12]] }], ["panel", "black", { pts: WAIST(27) }], ["chain", "red", { pts: [[-6, 0], [-4, 8], [0, 13], [4, 8], [6, 0]], w: 1.2 }], ["line", "red", { pts: [[0, 13], [0, 23]], w: 0.8 }]],
      over: [["fluff", "richManSnow", { at: [[-13.6, 14, 3.4], [-18.4, 12, 4.4], [-23, 14.6, 4], [13.6, 14, 3.4], [18.4, 12, 4.4], [23, 14.6, 4]] }], ["richManSpots", "black", { at: [[-19, 12.6, 1.4], [19, 12.6, 1.4]] }]],
      extra: [["richManGlasses", "richManRim"]],
    },
    winter: {
      ...FACES.winter, hair: { style: "richManWinterHair", color: "richManLime" }, eye: "#3f9c92", lip: "#d2767c", mouth: "winterW", skin: "porcelain", flush: 0.6, brow: "#5a4a34",
      x: -2, tilt: -8, lean: 3, pose: ["hip", "loose"], cheer: ["richManLip", "loose"],
      arms: { sleeve: "richManPink", to: 0.9, puff: 1.5, shiny: true },
      under: [["panel", "richManPink", { free: true, tone: DEEP, pts: [[-15, 6], [15, 6], [19, 40], [-19, 40]] }]],
      wear: [["panel", "black", { pts: [[-10, 1], [-6, 5], [0, 7], [6, 5], [10, 1], [13, 18], [0, 19.6], [-13, 18]] }], ["panel", "red", { sharp: true, tone: BASE, pts: [[-6, 12], [-3.4, 9.4], [3.4, 9.4], [6, 12], [3.4, 14.6], [-3.4, 14.6]] }], ["panel", "black", { pts: WAIST(27) }]],
      over: [["panel", "richManPink", { free: true, pts: [[-6, 0], [-13, 2], [-12, 10], [-14, 40], [-10, 40], [-8, 14]] }], ["panel", "richManPink", { free: true, pts: [[6, 0], [13, 2], [12, 10], [14, 40], [10, 40], [8, 14]] }]],
      extra: [["richManStreak", "richManMoss", { pts: [[3, -24], [13, -18], [23, -9], [33, -4]], w: [0.4, 1.4, 1.8, 0.4] }], ["richManStreak", "richManMoss", { pts: [[-14, -24], [-20, -14], [-23, -2], [-22, 12]], w: [0.4, 1.8, 2, 0.4] }]],
    },
    ningning: {
      ...FACES.ningning, hair: { style: "richManNingningHair", color: "coal" }, eye: "#8d8f5c", lip: "#c9828a", mouth: "ningningD",
      x: 2, tilt: 6, lean: -2, pose: ["loose", "loose"], cheer: ["loose", "richManJaw"],
      arms: { sleeve: "richManWine", to: 0.9, puff: 1.2 },
      under: [["panel", "richManWine", { free: true, tone: DEEP, pts: [[-15, 6], [15, 6], [17, 32], [-17, 32]] }]],
      wear: [["panel", "black", { pts: [[-12, 8], [0, 10], [12, 8], [12, 17], [0, 18], [-12, 17]] }], ["panel", "leather", { pts: WAIST(25) }], ["line", "gold", { pts: [[-13, 27.6], [0, 29], [13, 27.6]], w: 1.1 }]],
      over: [["panel", "richManWine", { free: true, pts: [[-5, 0], [-13, 3], [-12, 12], [-15, 32], [-9, 32], [-7, 14]] }], ["panel", "richManWine", { free: true, pts: [[5, 0], [13, 3], [12, 12], [15, 32], [9, 32], [7, 14]] }]],
      extra: [["ear", "honey"], ["stud", "gold", { at: [24, 12] }]],
    },
  },
  lemonade: { // fair warm skin, one loud hair colour each, glossy leather and candy colours
    base: { skin: "honey", blush: "#f0907e", rim: "#ffe9a0", fx: "#ffe45c", brow: "#3a2622" },
    karina: { // hot pink hair, wine leather coat open over a black zip corset
      ...FACES.karina, hair: { style: "lemonadeKarina", color: "lemonadePink" }, eye: "#3f6fa8", lip: "#c9707a", mouth: "karinaW", mole: [5, 20],
      idle: "shift", // the owner's pick: full hanging arms with the shift idle
      x: -2, tilt: 6, lean: -2, pose: ["loose", "loose"], cheer: ["lemonadePocket", "lemonadePocket"],
      arms: { sleeve: "lemonadeWine", to: 0.92, puff: 1.1, shiny: true, edge: DEEP },
      under: [["panel", "lemonadeWine", { free: true, tone: DEEP, pts: [[-13, 8], [13, 8], [17, 30], [18, 42], [-18, 42], [-17, 30]] }]],
      wear: [["panel", "black", { pts: [[-13, 9], [-7, 6], [-3, 7.6], [0, 10], [3, 7.6], [7, 6], [13, 9], [11, 22], [0, 24], [-11, 22]] }], ["line", "steel", { pts: [[0, 11], [0, 22]], w: 0.8, tone: LIGHT }], ["panel", "leather", { pts: WAIST(26) }],
        ["panel", "lemonadeWine", { free: true, sharp: true, tone: BASE, pts: [[-5, -1], [-14, 3], [-13.4, 15], [-13.8, 25], [-16.6, 32], [-17, 42], [-10, 42], [-7, 18], [-7, 8]] }], ["panel", "lemonadeWine", { free: true, sharp: true, tone: BASE, pts: [[5, -1], [14, 3], [13.4, 15], [13.8, 25], [16.6, 32], [17, 42], [10, 42], [7, 18], [7, 8]] }],
        ["line", "lemonadeWine", { pts: [[-11.4, 14], [-12.2, 23]], w: 0.6, tone: LIGHT }], ["line", "lemonadeWine", { pts: [[11.4, 14], [12.2, 23]], w: 0.6, tone: LIGHT }]],
      over: [["panel", "lemonadeWine", { free: true, sharp: true, tone: LIGHT, pts: [[-4, -2], [-11, 1], [-10.6, 7], [-6, 13]] }], ["panel", "lemonadeWine", { free: true, sharp: true, tone: LIGHT, pts: [[4, -2], [11, 1], [10.6, 7], [6, 13]] }]],
    },
    giselle: { // violet hair, boxy pale shirt with a blue tie, yellow and black striped skirt
      ...FACES.giselle, hair: { style: "lemonadeGiselle", color: "lemonadeViolet" }, eye: "#6d5a52", lip: "#c0716c", mouth: "giselleD",
      x: 2, tilt: -6, lean: 2, pose: ["hip", "loose"], cheer: ["hip", "lemonadeTie"],
      arms: { sleeve: "lemonadeShirt", to: 0.4, puff: 2 }, armL: { bands: [[0.82, "gold", 0.06]] },
      wear: [["panel", "lemonadeShirt", { pts: [[-14, 3], [-6, 0], [6, 0], [14, 3], [13, 13], [12, 22.4], [-12, 22.4], [-13, 13]] }], ["panel", "lemonadeYellow", { pts: WAIST(20.5) }], ["panel", "black", { sharp: true, tone: SHADE, pts: [[-16, 23.6], [16, 23.6], [16, 25.4], [-16, 25.4]] }], ["panel", "black", { sharp: true, tone: SHADE, pts: [[-16, 28], [16, 28], [16, 29.8], [-16, 29.8]] }],
        ["panel", "cobalt", { sharp: true, pts: [[-2.6, 2], [2.6, 2], [1.6, 6], [3.4, 16.4], [0, 20], [-3.4, 16.4], [-1.6, 6]] }], ["line", "cobalt", { pts: [[-2, 8], [2.4, 11]], w: 0.6, tone: SHINE }], ["line", "cobalt", { pts: [[-2.6, 13], [2.8, 16]], w: 0.6, tone: SHINE }]],
      over: [["panel", "lemonadeShirt", { sharp: true, tone: LIGHT, pts: [[-1, 2], [-6, -1], [-9, 3], [-5, 7]] }], ["panel", "lemonadeShirt", { sharp: true, tone: LIGHT, pts: [[1, 2], [6, -1], [9, 3], [5, 7]] }]],
    },
    winter: { // platinum bob, black patent jacket over a lime bandeau, blue metallic shorts
      ...FACES.winter, hair: { style: "lemonadeWinter", color: "lemonadePlatinum" }, eye: "#6f7f9c", lip: "#d07c78", mouth: "winterD", flush: 0.55, brow: "#6a4c3c",
      ...WINTER_STANCE, calm: { x: -2 }, x: 3, tilt: 4, lean: -2, cheer: ["lemonadeLift", "hip"], sing: "loose",
      arms: { sleeve: "leather", puff: 1.2, to: 0.9, shiny: true, edge: LIGHT },
      under: [["panel", "leather", { free: true, tone: DEEP, pts: [[-14, 6], [14, 6], [16, 22], [-16, 22]] }]],
      wear: [["panel", "lemonadeLime", { pts: TUBE_TOP }], ["panel", "lemonadeRoyal", { pts: WAIST(26) }], ["line", "lemonadeRoyal", { pts: [[-8, 29], [-4.6, 34]], w: 0.9, tone: SHINE }], ["line", "steel", { pts: [[-5, 0], [-3.4, 4], [0, 6], [3.4, 4], [5, 0]], w: 0.6, tone: SHADE }], ["line", "lemonadeYellow", { pts: [[-0.3, 6.6], [0.3, 6.8]], w: 1.5, tone: BASE }]],
      over: [["panel", "leather", { free: true, sharp: true, tone: BASE, pts: [[-5, -1], [-14, 3], [-14, 21], [-9, 22], [-7.6, 12]] }], ["panel", "leather", { free: true, sharp: true, tone: BASE, pts: [[5, -1], [14, 3], [14, 21], [9, 22], [7.6, 12]] }],
        ["panel", "leather", { free: true, sharp: true, tone: LIGHT, pts: [[-4, -2], [-11, 1], [-11, 6], [-7, 11]] }], ["panel", "leather", { free: true, sharp: true, tone: LIGHT, pts: [[4, -2], [11, 1], [11, 6], [7, 11]] }], ["lemonadeLemon", "lemonadeYellow"]],
      extra: [["ear", "honey"], ["stud", "steel", { at: [24, 12.4] }]],
    },
    ningning: { // lemon yellow hair, glossy pink bra top, navy sequinned skirt
      ...FACES.ningning, hair: { style: "lemonadeNingning", color: "lemonadeYellow" }, eye: "#5f8a3c", lip: "#c97f70", mouth: "ningningW", mole: [15.4, 14.4],
      idle: "shift", keepArms: true, // the owner's pick: the v1 arms with the shift idle
      x: -5, tilt: -6, lean: 2, pose: ["loose", "hip"], cheer: ["lemonadeAimL", "lemonadeAimR"],
      arms: { bands: [[0.86, "lemonadeCandy", 0.07]] },
      wear: [["line", "black", { pts: [[-9, 1], [-7, 9]], w: 1, tone: DEEP }], ["line", "black", { pts: [[9, 1], [7, 9]], w: 1, tone: DEEP }], ["panel", "lemonadeCandy", { pts: [[-13, 10], [-7, 7], [0, 11], [7, 7], [13, 10], [12, 17], [6, 19], [0, 16], [-6, 19], [-12, 17]] }], ["line", "lemonadeCandy", { pts: [[-9, 12.4], [-6, 11]], w: 0.8, tone: SHINE }], ["panel", "midnight", { pts: WAIST(26) }], ...[[-8, 29.6], [-2.6, 31.4], [2.6, 29.4], [8, 31]].map(([x, y]) => ["line", "steel", { pts: [[x, y], [x + 0.4, y]], w: 0.7 }])],
      over: [["lemonadeNozzle", "gold", { hose: "lemonadeRoyal" }]],
    },
  },
  "kiss-n-tell": { // Y2K beach-club colour: one loud top each over low shorts and a studded belt
    base: { skin: "honey", blush: "#f28a92", rim: "#ffb0c8", fx: "#ffc2dc", brow: "#2a1c1c" },
    karina: {
      ...FACES.karina, hair: { style: "kissNTellKarinaHair", color: "kissNTellRaven" }, eye: "#7d7f92", lip: "#c9646c", mouth: "karinaD",
      x: -4, tilt: 5, lean: -3, pose: ["loose", "hip"], cheer: ["hip", "hip"],
      armL: { sleeve: "cobalt", from: 0.2, to: 0.6, puff: 1.8, bands: [[0.88, "gold", 0.06]] }, armR: { sleeve: "cobalt", to: 0.44, puff: 1.4, bands: [[0.86, "aqua", 0.06]] },
      wear: [["panel", "kissNTellWhite", { pts: WAIST(28) }], ["line", "kissNTellPink", { pts: [[-13, 28], [0, 29], [13, 28]], w: 1.4, tone: BASE }], ["panel", "steel", { sharp: true, tone: LIGHT, pts: [[-3, 27], [2, 27], [2, 31.6], [-3, 31.6]] }], ["line", "aqua", { pts: [[-5, 0], [-7, 9]], w: 0.8 }], ["line", "aqua", { pts: [[5, 0], [6, 6]], w: 0.8 }],
        ["panel", "cobalt", { pts: [[-15, 10], [-6, 8.6], [4, 5], [13, 2], [15, 8], [12, 19], [2, 21.6], [-8, 25], [-13, 24]] }],
        ["panel", "red", { sharp: true, tone: LIGHT, pts: [[-6, 11], [-3, 14], [0, 10], [3, 13], [6, 9], [5.4, 18], [-4.6, 19]] }]],
      extra: [["kissNTellHoop", "kissNTellWhite", { at: [-24.6, 14] }], ["kissNTellHoop", "kissNTellWhite", { at: [24.6, 14] }]],
    },
    giselle: {
      ...FACES.giselle, hair: { style: "kissNTellGiselleHair", color: "jet" }, eye: "#96683f", lip: "#cf6f74", mouth: "giselleD",
      x: 2, tilt: -6, lean: 2, pose: ["loose", "loose"], cheer: ["waist", "waist"],
      armR: { bands: [[0.36, "kissNTellPink", 0.07], [0.62, "kissNTellPlum", 0.03]] },
      wear: [["panel", "kissNTellSky", { pts: WAIST(27) }], ["line", "kissNTellPlum", { pts: [[-13, 27.6], [0, 28.8], [13, 27.6]], w: 1.4, tone: BASE }],
        ["panel", "kissNTellPink", { pts: [[-5, -4], [5, -4], [7, 3], [11, 9], [12, 16], [10.6, 23], [0, 24.4], [-10.6, 23], [-12, 16], [-11, 9], [-7, 3]] }], ["panel", "kissNTellPink", { tone: LIGHT, pts: [[9, 4], [12, 10], [2, 17], [-8, 22], [-4, 15]] }], ["line", "kissNTellPink", { pts: [[8, 4], [3, 12], [-9, 20]], w: 0.7, tone: SHADE }], ["line", "kissNTellPink", { pts: [[-5, 1], [0, 3], [5, 1]], w: 0.7, tone: SHADE }]],
    },
    winter: {
      ...FACES.winter, hair: { style: "kissNTellWinterHair", color: "kissNTellBlonde" }, eye: "#5f93b4", lip: "#d2626c", mouth: "winterD", brow: "#8a6236",
      x: 0, tilt: -6, lean: 2, pose: ["loose", "loose"], cheer: ["kissNTellInHair", "kissNTellRaise"],
      arms: { bands: [[0.86, "steel", 0.05]] },
      wear: [["panel", "denim", { pts: WAIST(26) }], ["line", "aqua", { pts: [[-13, 25.6], [0, 26.4], [13, 25.6]], w: 0.8 }], ["line", "kissNTellPlum", { pts: [[-13, 28], [0, 28.8], [13, 28]], w: 1.1 }],
        ["panel", "kissNTellYellow", { pts: [[-10, 0], [-6.6, 1], [-5, 6], [0, 7.6], [5, 6], [6.6, 1], [10, 0], [11, 7], [13, 11], [12, 20], [0, 21.4], [-12, 20], [-13, 11], [-11, 7]] }],
        ["line", "black", { pts: [[-7, 11], [7, 11]], w: 0.7, tone: SHADE }], ["line", "black", { pts: [[-3.4, 14], [3.4, 14]], w: 0.7, tone: SHADE }], ["line", "black", { pts: [[-6, 17], [6, 17]], w: 0.7, tone: SHADE }]],
    },
    ningning: {
      ...FACES.ningning, hair: { style: "kissNTellNingningHair", color: "kissNTellMocha" }, eye: "#5b8fa0", lip: "#b8394c", mouth: "ningningD",
      x: 0, tilt: 5, lean: -2, pose: ["loose", "loose"], cheer: ["hip", "kissNTellThrow"],
      armR: { bands: [[0.4, "steel", 0.04], [0.54, "steel", 0.03]] },
      wear: [["panel", "denim", { pts: WAIST(28) }], ["line", "kissNTellPink", { pts: [[-13, 28.4], [0, 29.8], [13, 28.4]], w: 1.5, tone: BASE }],
        ["line", "kissNTellPlum", { pts: [[-4.4, -1], [0, 9]], w: 1.2, tone: BASE }], ["line", "kissNTellPlum", { pts: [[4.4, -1], [0, 9]], w: 1.2, tone: BASE }],
        ["panel", "kissNTellWhite", { pts: [[-13, 8], [-7, 6], [0, 10], [7, 6], [13, 8], [12, 21], [0, 22.6], [-12, 21]] }], ["line", "kissNTellPlum", { pts: [[-7, 15], [-5, 12.6], [-3, 15.4], [0, 13], [2, 15.4], [6, 13]], w: 0.7, tone: BASE }], ["panel", "steel", { sharp: true, tone: LIGHT, pts: [[-3, 27.4], [2, 27.4], [2, 32], [-3, 32]] }], ["line", "kissNTellWhite", { pts: [[-9, 1], [-8.6, 8]], w: 0.9 }], ["line", "kissNTellWhite", { pts: [[9, 1], [8.6, 8]], w: 0.9 }]],
      extra: [["kissNTellStreaks", "kissNTellCaramel", { from: "kissNTellMocha", locks: [[-1, 10, 4, 5], [-1, 19, 12, 4.6], [1, 17, 4, 4]] }], ["ear", "honey"], ["kissNTellHoop", "steel", { at: [24.4, 13.6], rx: 3.4, ry: 4.6, w: 1.6 }]],
    },
  },
};

// ---------- Output ----------
const OUT = path.join(__dirname, "..", "media", "stage");
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0); out.write(type, 4, "ascii"); data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}
/** Encode raw RGBA as an 8-bit truecolour-alpha PNG. */
function png(raw, w, h) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr.set([8, 6, 0, 0, 0], 8);
  const lines = Buffer.alloc((w * 4 + 1) * h); // filter byte 0 (none), then the row
  for (let y = 0; y < h; y++) raw.copy(lines, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(lines, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

const frames = [], states = {}, transitions = {}; // a frame is a function from a recipe to its stance
const addState = (name) => { const s = STATES[name], start = frames.length; s.frames.forEach((_, i) => frames.push((r) => stance(r, name, i))); states[name] = { frames: s.order.map((i) => start + i), fps: s.fps }; };
const addTransition = ([a, b]) => { // from the first frame of one state to the first frame of the next
  transitions[`${a}>${b}`] = { frames: STEPS.map((_, i) => frames.length + i), fps: 12 };
  for (const t of STEPS) frames.push((r) => between(stance(r, a), stance(r, b), t));
};
Object.keys(STATES).filter((n) => !LATER.states.includes(n)).forEach(addState); TRANSITIONS.forEach(addTransition);
LATER.states.forEach(addState); LATER.transitions.forEach(addTransition);
const sw = W * frames.length;
for (const [era, { base, ...members }] of Object.entries(ERAS)) for (const [slug, recipe] of Object.entries(members)) {
  const strip = Buffer.alloc(sw * H * 4), r = { ...base, ...recipe };
  frames.forEach((pose, i) => { const b = paint(pose(r)); for (let y = 0; y < H; y++) b.copy(strip, (y * sw + i * W) * 4, y * W * 4, (y + 1) * W * 4); });
  fs.mkdirSync(path.join(OUT, era), { recursive: true });
  fs.writeFileSync(path.join(OUT, era, slug + ".png"), png(strip, sw, H));
}
const meta = { frameWidth: W, frameHeight: H, frameCount: frames.length, states, transitions, eras: Object.fromEntries(Object.entries(ERAS).map(([e, { base, ...m }]) => [e, Object.keys(m)])) };
fs.writeFileSync(path.join(OUT, "sprites.json"), JSON.stringify(meta, null, 2) + "\n");
