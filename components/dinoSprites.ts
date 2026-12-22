// ─── Runner artwork ──────────────────────────────────────────────────────────
// Pets and weapons are small, pre-cleaned images in /public/sprites/runner; each
// playable dino is an atlas of drawn frames there (hero-N.webp, see dino/frames.ts).
// Everything they meet is in one atlas there: see dino/atlas.ts. Clouds, lettering
// and light are painted below, once at start-up, so a frame costs one drawImage
// per object.

export type Weapon = "mp5" | "ak47" | "deagle";
export type Bitmap = HTMLCanvasElement;

export const DINO_COUNT = 10;
export const PET_COUNT = 6;

export const CLOUD = ["  ###", " #####", "#######"];

export interface WeaponSpec {
  /** Drawn width, in art pixels (a dino is 34 tall). */
  width: number;
  /** The gripping hand and the end of the barrel, as fractions of the image. */
  grip: [number, number];
  muzzle: [number, number];
  /** Where the other hand steadies it. Without this it is fired one-handed. */
  support?: [number, number];
  /** How far a shot pushes it back, in source pixels, and how much the barrel climbs, in radians. */
  kick: [number, number];
  /** Rounds it takes to bring a visitor down, and seconds between them. */
  rounds: number;
  interval: number;
  speed: number;
  /** How far rounds wander around the target, in art pixels. */
  spread: number;
  recoil: number;
  /** Plasma bolt length and thickness, in art pixels. */
  bolt: [number, number];
  shake?: boolean;
  /** Pause before the next burst at a visitor that is still standing. */
  follow: number;
}

export const WEAPONS: Record<Weapon, WeaponSpec> = {
  // One heavy round that rattles the page.
  deagle: {
    width: 10, grip: [0.22, 0.6], muzzle: [1, 0.17], kick: [10, 0.34],
    rounds: 1, interval: 0, speed: 1700, spread: 0, recoil: 7, bolt: [20, 2.6], shake: true, follow: 0.55,
  },
  // The fastest: a hose of small, light rounds (about 18 a second).
  mp5: {
    width: 16, grip: [0.35, 0.6], muzzle: [1, 0.26], support: [0.77, 0.4], kick: [3, 0.05],
    rounds: 11, interval: 0.055, speed: 1500, spread: 3.2, recoil: 2, bolt: [11, 1.25], follow: 0.1,
  },
  // Real-world AK pace (600 a minute): slower than the MP5, with more punch.
  ak47: {
    width: 20, grip: [0.33, 0.5], muzzle: [1, 0.235], support: [0.7, 0.36], kick: [6, 0.1],
    rounds: 6, interval: 0.1, speed: 1500, spread: 2, recoil: 3, bolt: [15, 1.8], follow: 0.12,
  },
};

export const canvasOf = (width: number, height: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width);
  canvas.height = Math.ceil(height);
  return canvas;
};

/**
 * Paints a plasma bolt once: white-hot head, cyan body, electric-blue halo and a
 * tapering tail. The deep blue rim is what keeps it visible on the cream page.
 * The head sits `PLASMA_PAD * thickness` in from the right edge.
 */
export const PLASMA_PAD = 4;
export function bakePlasma(length: number, thickness: number): Bitmap {
  const pad = PLASMA_PAD * thickness;
  const canvas = canvasOf(length + pad * 2, pad * 2);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const head = canvas.width - pad;
  const layer = (radius: number, reach: number, rgb: string, alpha: number, glow: number) => {
    const tail = head - length * reach;
    const fade = ctx.createLinearGradient(tail, 0, head, 0);
    fade.addColorStop(0, `rgba(${rgb}, 0)`);
    fade.addColorStop(0.75, `rgba(${rgb}, ${alpha})`);
    ctx.fillStyle = fade;
    ctx.shadowColor = `rgba(${rgb}, ${alpha})`;
    ctx.shadowBlur = glow;
    ctx.beginPath();
    ctx.moveTo(tail, pad);
    ctx.quadraticCurveTo(head - radius * 2, pad - radius, head, pad - radius);
    ctx.arc(head, pad, radius, -Math.PI / 2, Math.PI / 2);
    ctx.quadraticCurveTo(head - radius * 2, pad + radius, tail, pad);
    ctx.fill();
  };
  layer(thickness * 1.5, 1, "28, 96, 255", 0.6, thickness * 2.5);
  layer(thickness * 1.1, 0.9, "38, 156, 255", 0.95, thickness * 1.5);
  layer(thickness * 0.82, 0.7, "150, 232, 255", 1, thickness * 0.5);
  layer(thickness * 0.58, 0.55, "255, 255, 255", 1, 0);
  return canvas;
}

const LIGHT = {
  plasma: ["255, 255, 255", "150, 232, 255", "38, 140, 255"],
  ember: ["255, 252, 230", "255, 206, 74", "255, 110, 20"],
};

/** A round glow: plasma for the dino's own shots, ember for danger. */
export function bakeGlow(radius: number, kind: keyof typeof LIGHT): Bitmap {
  const canvas = canvasOf(radius * 2, radius * 2);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const [core, body, edge] = LIGHT[kind];
  const glow = ctx.createRadialGradient(radius, radius, 0, radius, radius, radius);
  glow.addColorStop(0, `rgba(${core}, 1)`);
  glow.addColorStop(0.25, `rgba(${body}, 1)`);
  glow.addColorStop(0.5, `rgba(${edge}, 0.6)`);
  glow.addColorStop(1, `rgba(${edge}, 0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

/** The flash of a hit: an eight-pointed white star in a blue haze. */
export function bakeStar(radius: number): Bitmap {
  const canvas = bakeGlow(radius, "plasma");
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  // Let the haze fade well before the tips of the star.
  ctx.globalCompositeOperation = "destination-in";
  const fade = ctx.createRadialGradient(radius, radius, 0, radius, radius, radius * 0.85);
  fade.addColorStop(0.2, "rgba(0, 0, 0, 0.9)");
  fade.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(28, 110, 255, 0.9)";
  ctx.shadowBlur = radius * 0.16;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const reach = radius * (i % 2 ? 0.16 : i % 4 ? 0.52 : 0.88), angle = (i / 16) * Math.PI * 2;
    ctx.lineTo(radius + Math.cos(angle) * reach, radius + Math.sin(angle) * reach);
  }
  ctx.fill();
  return canvas;
}

// Lettering, three by five; each digit is one row, read as binary.
const GLYPHS: Record<string, string> = {
  "0": "75557", "1": "26227", "2": "71747", "3": "71717", "4": "55711", "5": "74717", "6": "74757", "7": "71122",
  "8": "75757", "9": "75717", A: "25755", B: "65656", C: "34443", D: "65556", H: "55755", I: "72227", J: "11152", M: "57755", W: "55775", X: "55255", E: "74647", L: "44447", N: "65555", O: "75557", P: "65644",
  R: "65655", S: "74717", T: "72222", U: "55557", V: "55552", Y: "55222", "+": "02720", "/": "11244", "^": "27222", "\u00b7": "00200", " ": "00000",
};

/** Paints a line of small pixel lettering once. */
export function bakeText(text: string, cell: number, color: string): Bitmap {
  const rows = [0, 1, 2, 3, 4].map((row) =>
    [...text].map((c) => (+GLYPHS[c][row]).toString(2).padStart(3, "0").replace(/0/g, " ").replace(/1/g, "#")).join(" "));
  return bake(rows, cell, color);
}

/** Draws a pixel grid once. `cell` is the size of one art pixel in device pixels. */
export function bake(rows: string[], cell: number, color: string): Bitmap {
  const canvas = document.createElement("canvas");
  const columns = Math.max(...rows.map((row) => row.length));
  canvas.width = Math.ceil(columns * cell);
  canvas.height = Math.ceil(rows.length * cell);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = color;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === " ") continue;
      // Snap both edges so neighbouring cells never leave a seam or overlap.
      const left = Math.round(x * cell);
      const top = Math.round(y * cell);
      ctx.fillRect(left, top, Math.round((x + 1) * cell) - left, Math.round((y + 1) * cell) - top);
    }
  });
  return canvas;
}

export async function loadSprite(name: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = `/sprites/runner/${name}.webp`;
  await image.decode();
  return image;
}
