// ─── Everything that can appear in the runner ────────────────────────────────
// Sizes come from the atlas; this file says how each object behaves.
//
// `boxes` are the parts that can be touched, as fractions of the picture
// [left, top, right, bottom]. They are slightly smaller than the artwork, so a
// near miss is a miss. `stage` is when an object starts to appear and when it
// reaches its full share: 0 to 1 is the first 30 seconds, 1 to 2 the next 60,
// 2 to 3 the 90 after that.

export type Box = [number, number, number, number];
export type Stage = [from: number, full: number];

export type GroundEnemy =
  | "raptor" | "runner" | "armoured" | "spiked" | "stego" | "crusher" | "shell" | "magma" | "ice" | "robo";
export type AirEnemy = "bird" | "hawk" | "buzzer" | "drone" | "ptera";
export type Hazard = "spikyBall" | "rollingRock" | "turret";
export type EnemyKind = GroundEnemy | AirEnemy | Hazard;

export interface EnemySpec {
  move: "walk" | "charge" | "swoop" | "zigzag" | "hover" | "bounce" | "roll" | "turret";
  /** Weapon bursts needed to bring it down. 0: plasma has no effect, so jump. */
  health: number;
  /** Own speed in px/s, on top of the ground passing by. Flyers: attack speed. */
  speed: number;
  /** How often it is drawn compared with others in the same deck. */
  weight: number;
  stage: Stage;
  box: Box;
  points: number;
  /** Hearts lost on contact. */
  damage?: number;
}

export const ENEMIES: Record<EnemyKind, EnemySpec> = {
  // On the ground
  raptor: { move: "walk", health: 1, speed: 150, weight: 2.6, stage: [0, 0], box: [0.12, 0.08, 0.72, 1], points: 20 },
  runner: { move: "walk", health: 1, speed: 235, weight: 2.2, stage: [0, 0.4], box: [0.12, 0.1, 0.72, 1], points: 30 },
  spiked: { move: "walk", health: 2, speed: 90, weight: 2.4, stage: [0, 0.5], box: [0.08, 0.15, 0.85, 1], points: 40 },
  ice: { move: "walk", health: 2, speed: 115, weight: 2.2, stage: [0.55, 1], box: [0.08, 0.15, 0.85, 1], points: 45 },
  shell: { move: "walk", health: 2, speed: 78, weight: 2.1, stage: [0.65, 1.1], box: [0.1, 0.08, 0.92, 1], points: 50 },
  armoured: { move: "walk", health: 3, speed: 70, weight: 2, stage: [0.75, 1.2], box: [0.08, 0.12, 0.85, 1], points: 60 },
  magma: { move: "walk", health: 2, speed: 85, weight: 2, stage: [1, 1.4], box: [0.08, 0.15, 0.85, 1], points: 60, damage: 2 },
  stego: { move: "walk", health: 3, speed: 55, weight: 2, stage: [0.9, 1.3], box: [0.1, 0.15, 0.82, 1], points: 60 },
  crusher: { move: "walk", health: 4, speed: 62, weight: 1.7, stage: [1.25, 1.7], box: [0.06, 0.06, 0.78, 1], points: 100 },
  robo: { move: "charge", health: 3, speed: 230, weight: 1.6, stage: [1.35, 1.8], box: [0.06, 0.06, 0.86, 1], points: 120 },
  // In the air
  bird: { move: "swoop", health: 1, speed: 300, weight: 2.6, stage: [0, 0], box: [0.1, 0.2, 0.8, 0.8], points: 20 },
  hawk: { move: "swoop", health: 1, speed: 410, weight: 2.4, stage: [0.3, 0.8], box: [0.15, 0.4, 0.85, 0.95], points: 30 },
  buzzer: { move: "zigzag", health: 1, speed: 260, weight: 2.3, stage: [0.45, 0.9], box: [0.2, 0.3, 0.8, 0.95], points: 35 },
  drone: { move: "hover", health: 2, speed: 330, weight: 2, stage: [0.85, 1.3], box: [0.2, 0.2, 0.8, 0.9], points: 60 },
  ptera: { move: "swoop", health: 3, speed: 340, weight: 1.8, stage: [1.15, 1.6], box: [0.12, 0.2, 0.7, 0.8], points: 90 },
  // Hazards that move or shoot
  spikyBall: { move: "bounce", health: 1, speed: 55, weight: 2.6, stage: [0.1, 0.4], box: [0.12, 0.12, 0.88, 0.9], points: 15 },
  rollingRock: { move: "roll", health: 0, speed: 100, weight: 2.2, stage: [0.4, 0.8], box: [0.08, 0.08, 0.92, 1], points: 0 },
  turret: { move: "turret", health: 2, speed: 230, weight: 2, stage: [0.8, 1.3], box: [0.08, 0.05, 0.95, 1], points: 60 },
};

export type PropKind =
  | "rockSmall" | "rockPile" | "boulder" | "log" | "crate" | "crateStack" | "barrier" | "boostPad"
  | "spikesS" | "spikesM" | "spikesL" | "cactusS" | "cactusM" | "cactusL"
  | "platform" | "gap" | "movingPlatform" | "boostPlatform" | "spring" | "hanging" | "portal"
  | "mine" | "laser";

export interface PropSpec {
  weight: number;
  stage: Stage;
  boxes: Box[];
  /** hurdle: hurts from the side. step: hopped onto by itself. The rest never hurt. */
  type: "hurdle" | "step" | "gap" | "spring" | "hanging" | "portal";
  /** Has a flat top the dino can land on and run along. */
  top?: boolean;
}

export const PROPS: Record<PropKind, PropSpec> = {
  rockSmall: { type: "hurdle", weight: 2.2, stage: [0, 0], boxes: [[0.12, 0.3, 0.88, 1]] },
  crate: { type: "hurdle", weight: 2.2, stage: [0, 0], boxes: [[0.04, 0.02, 0.96, 1]], top: true },
  cactusS: { type: "hurdle", weight: 2.2, stage: [0, 0], boxes: [[0.1, 0.12, 0.9, 1]] },
  log: { type: "hurdle", weight: 2, stage: [0, 0.2], boxes: [[0.03, 0.08, 0.97, 1]], top: true },
  spikesS: { type: "hurdle", weight: 2.4, stage: [0, 0.2], boxes: [[0.06, 0.25, 0.94, 1]] },
  rockPile: { type: "hurdle", weight: 2, stage: [0, 0.3], boxes: [[0.05, 0.5, 0.95, 1], [0.32, 0.06, 0.8, 0.5]] },
  cactusM: { type: "hurdle", weight: 2, stage: [0, 0.3], boxes: [[0.08, 0.3, 0.92, 0.75], [0.33, 0.06, 0.67, 1]] },
  spikesM: { type: "hurdle", weight: 2.4, stage: [0.05, 0.35], boxes: [[0.05, 0.25, 0.95, 1]] },
  crateStack: { type: "hurdle", weight: 2, stage: [0.08, 0.45], boxes: [[0.02, 0.5, 0.98, 1], [0.34, 0.03, 0.66, 0.5]] },
  boulder: { type: "hurdle", weight: 2, stage: [0.1, 0.5], boxes: [[0.08, 0.1, 0.92, 1]] },
  barrier: { type: "hurdle", weight: 2, stage: [0.25, 0.65], boxes: [[0.03, 0.05, 0.97, 1]], top: true },
  cactusL: { type: "hurdle", weight: 2, stage: [0.3, 0.75], boxes: [[0.06, 0.3, 0.94, 0.75], [0.33, 0.05, 0.67, 1]] },
  spikesL: { type: "hurdle", weight: 2.4, stage: [0.35, 0.8], boxes: [[0.05, 0.5, 0.95, 1], [0.24, 0.12, 0.82, 0.5]] },
  gap: { type: "gap", weight: 2.2, stage: [0.3, 0.7], boxes: [[0.25, 0, 0.74, 1]] },
  platform: { type: "hurdle", weight: 2, stage: [0, 0.4], boxes: [[0.02, 0.02, 0.98, 1]], top: true },
  movingPlatform: { type: "hurdle", weight: 2, stage: [0.15, 0.55], boxes: [[0.02, 0.02, 0.98, 1]], top: true },
  boostPad: { type: "step", weight: 2, stage: [0.1, 0.5], boxes: [[0.03, 0.05, 0.97, 1]], top: true },
  boostPlatform: { type: "step", weight: 1.8, stage: [0.5, 1], boxes: [[0.02, 0.02, 0.98, 1]], top: true },
  spring: { type: "spring", weight: 2, stage: [0.12, 0.55], boxes: [[0.1, 0.1, 0.9, 1]] },
  hanging: { type: "hanging", weight: 0, stage: [0, 0], boxes: [[0.02, 0.55, 0.98, 1]], top: true },
  portal: { type: "portal", weight: 1.1, stage: [0.7, 1.2], boxes: [[0.35, 0.3, 0.65, 1]] },
  mine: { type: "hurdle", weight: 2.2, stage: [0.6, 1], boxes: [[0.14, 0.14, 0.86, 1]] },
  laser: { type: "hurdle", weight: 2, stage: [0.95, 1.4], boxes: [[0.06, 0.03, 0.94, 1]] },
};

/** Hurdles side by side, cleared together in one jump. */
export const COMBOS: PropKind[][] = [
  ["rockSmall", "cactusS"], ["spikesS", "rockSmall"], ["rockSmall", "crate"], ["cactusS", "cactusM"], ["crate", "cactusM"],
  ["spikesS", "spikesM"], ["crate", "spikesS"], ["rockPile", "cactusS"], ["log", "rockSmall"],
  ["rockSmall", "cactusS", "rockSmall"], ["cactusS", "rockSmall", "cactusS"], ["rockSmall", "spikesS", "cactusS"],
  // Low and tall side by side, so a row of hurdles has a skyline.
  ["rockSmall", "cactusM"], ["spikesS", "rockPile"], ["crate", "rockPile"], ["log", "cactusM"], ["cactusM", "spikesS", "rockSmall"],
  ["rockSmall", "crateStack"], ["spikesS", "cactusM", "spikesS"],
];

/** Hurdles one jump apart: land, and straight up again. */
export const SEQUENCES: PropKind[][] = [
  ["rockSmall", "spikesS"], ["crate", "cactusS"], ["log", "spikesS"], ["spikesS", "spikesM"], ["cactusS", "cactusM"],
  ["rockPile", "spikesM"], ["gap", "spikesS"], ["crateStack", "cactusM"], ["boulder", "spikesM"], ["log", "gap"],
  ["spikesS", "spikesM", "spikesL"], ["crate", "crateStack", "barrier"], ["cactusS", "cactusM", "cactusL"],
  ["rockSmall", "rockPile", "boulder"], ["barrier", "spikesL"], ["spikesL", "cactusL", "gap"],
  ["cactusM", "rockSmall", "crateStack"], ["rockPile", "cactusS", "cactusM"], ["log", "crateStack", "spikesS"],
];

/* The decks. A run is a series of beats, each drawing its objects from these. */
export const GROUND = ["raptor", "runner", "spiked", "ice", "shell", "armoured", "stego", "magma", "crusher", "robo"] as const satisfies readonly GroundEnemy[];
export const AIR = ["bird", "hawk", "buzzer", "drone", "ptera"] as const satisfies readonly AirEnemy[];
export const HURDLES = [
  "rockSmall", "crate", "cactusS", "spikesS", "log", "rockPile", "cactusM", "spikesM", "crateStack", "gap", "boulder", "barrier", "cactusL", "spikesL",
] as const satisfies readonly PropKind[];
export const PLATFORMS = ["platform", "boostPad", "movingPlatform", "spring", "boostPlatform", "portal"] as const satisfies readonly PropKind[];
export const HAZARDS = ["spikyBall", "rollingRock", "mine", "turret", "laser"] as const satisfies readonly (Hazard | PropKind)[];

export type Beat = "hurdle" | "combo" | "sequence" | "ground" | "pack" | "air" | "flock" | "mixed" | "hazard" | "platform" | "rest";
/** `weight` moves from its first value to its second as the run gets harder. */
export const BEATS: Record<Beat, { weight: [early: number, late: number]; stage: Stage }> = {
  hurdle: { weight: [3, 2.4], stage: [0, 0] },
  combo: { weight: [3.8, 3.6], stage: [0, 0] },
  sequence: { weight: [2.6, 3.8], stage: [0, 0.3] },
  ground: { weight: [4.4, 3.4], stage: [0, 0] },
  pack: { weight: [2, 4.6], stage: [0.2, 0.8] },
  air: { weight: [1.1, 0.8], stage: [0, 0] },
  flock: { weight: [0.6, 1], stage: [0.3, 0.8] },
  mixed: { weight: [0.8, 3], stage: [0.8, 1.6] },
  hazard: { weight: [1.8, 3.2], stage: [0.1, 0.8] },
  platform: { weight: [2.3, 2.6], stage: [0, 0.3] },
  rest: { weight: [0.6, 0.6], stage: [0.1, 0.4] },
};

export type ItemKind = "coin" | "gem" | "shield" | "speed" | "heart";
export const ITEMS: Record<ItemKind, { points: number; seconds?: number }> = {
  coin: { points: 10 },
  gem: { points: 50 },
  shield: { points: 25, seconds: 7 },
  speed: { points: 25, seconds: 4.5 },
  heart: { points: 25 },
};
