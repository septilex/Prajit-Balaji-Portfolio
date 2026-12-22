import type { WeaponSpec } from "../dinoSprites";
import { ATLAS, type SpriteName } from "./atlas";
import { BODIES, FRAME, MOVES } from "./frames";
import { PET_MOVES } from "./pets";
import { HIGHEST_AIM, LOWEST_AIM, TALL, aimIndex, holdAt } from "./rig";
import {
  AIR, BEATS, COMBOS, ENEMIES, GROUND, HAZARDS, HURDLES, ITEMS, PLATFORMS, PROPS, SEQUENCES,
  type Beat, type Box, type EnemyKind, type ItemKind, type PropKind, type Stage,
} from "./catalog";

/* ═══════════════════════════════════════════════════════════════════════════
   The runner's world: movement, combat, collisions and what appears when.
   No drawing and no browser APIs, so tests can run it on its own.

   How it stays fair. The only move is a jump and the dino never leaves its
   column, so every danger comes down to one question: when does it cross that
   column, for how long, and how high is it? Each object books that moment (a
   `Crossing`) before it appears, and is turned away if there is not enough time
   to land from one jump and start the next. Nothing that happens later, such as
   being shot, changes when an object arrives. Whatever is on screen can
   therefore always be cleared, even with the gun switched off.

   The director fills that same timeline from left to right, one beat after
   another, up to the edge of the screen. There are no separate timers to starve
   each other: how busy the game is follows from the space left between beats.

   Two clocks: `t` is world time, which runs faster as the run gets harder;
   jumping and shooting use real seconds. Distances are CSS pixels.
   ═══════════════════════════════════════════════════════════════════════════ */

export const GROUND_SPEED = 180;
export const GRAVITY = 1800;
export const TAP_JUMP = 540;
const MAX_JUMP = 790;
/** The push of a second jump in mid-air, on top of half of whatever upward speed is left. */
const AIR_JUMP = 480;
const SPRING_JUMP = 820;
const WINDUP = 0.45;
const APPROACH = 200;
const BOOST = 1.18;
/** World speed at the start of a run, and how much is added by the end of the climb. */
const FIRST_PACE = 1.15;
const PACE_RISE = 0.55;
/** Just after a hit the world eases off. Everything must be clearable at this speed too. */
const EASE_OFF = 0.92;
/** Late taps still count for this long after stepping off an edge; early ones are kept until landing. */
const LEDGE = 0.1;
const BUFFER = 0.15;
/** Time on the ground between two jumps. */
const RECOVERY = 0.14;
/** Between visitors the weapon hangs slightly muzzle-down. */
const REST_AIM = 0.16;
/** The dino looks after itself until a person jumps, and again this long after. */
const HANDOVER = 8;
export const MAX_HEARTS = 3;
const LIGHT: EnemyKind[] = ["raptor", "runner", "spiked", "ice", "shell"];
const PLASMA = ["#ffffff", "#8fe3ff", "#2fa8ff"];
const EMBER = ["#fbe093", "#d09d4b", "#a87530"];
const DUST = "#918778";
const DUSTS = ["#8c7a62", "#a8916f", "#c0a988"];
/** Strides a second at normal pace. */
const STRIDES = 2.35;
/** Where in the stride a foot pushes off, and how far behind the hip its heel is then (source px). */
const PUSH_OFF = 0.44;
const HEEL = 34;
/** Whether a stride that went from `from` to `to` (wrapping at 1) went past `mark`. */
const passed = (from: number, to: number, mark: number) => (to - mark + 1) % 1 < (to - from + 1) % 1;
/** The pet takes quicker, shorter steps than the dino. */
const PET_CADENCE = 1.3;
const LANDING = 0.15;
const FLINCH = 0.24;

export interface Layout {
  W: number; H: number; ground: number; px: number; inline: boolean;
  /** Left edge of the dino once it has run in. */
  rest: number;
  dinoW: number; dinoH: number; petW: number; petH: number;
  /** Which of the ten characters is playing. */
  skin?: number;
  /** Where hearts and score go. Without it they sit below the ground. */
  hud?: { x: number; y: number };
  /** Flyers stay below this, clear of the page's title. */
  ceiling?: number;
  gunW: number; gunH: number;
}

export interface Runner { y: number; vy: number; air: boolean }
export interface Enemy {
  active: boolean; kind: EnemyKind; serial: number;
  x: number; y: number; w: number; h: number;
  baseY: number; strikeY: number; fromX: number; fromY: number;
  phase: "approach" | "windup" | "attack" | "leave";
  age: number; clock: number; engageX: number; at: number;
  /** Seconds in range, and how many of them pass before the dino fires. */
  seen: number; fireAt: number;
  hits: number; committed: number;
  jolt: number; flash: number; turn: number; seed: number;
  /** Shell dinos tuck in now and then; plasma mostly glances off. */
  curled: boolean;
  /** 0 to 1 while a shot or a charge is being prepared. */
  charge: number;
  shotsAt: number[];
  touched: boolean;
  /** Its own speed, and whoever runs beside it: the pair is cleared in one jump. */
  own: number; twin: Enemy | null;
}
export interface Prop {
  active: boolean; kind: PropKind; at: number; x: number; w: number; h: number;
  /** Height of the bottom edge above the ground. */
  lift: number;
  ridden: boolean; touched: boolean; used: boolean;
  /** Seconds since it was triggered, or -1. */
  since: number;
}
export interface Item { active: boolean; kind: ItemKind; at: number; x: number; y: number; seed: number }
export interface Shot { active: boolean; x: number; y: number; angle: number; target: Enemy; serial: number; offX: number; offY: number; age: number }
export interface Bolt { active: boolean; x: number; y: number; vx: number; vy: number; age: number }
export interface Glow { active: boolean; x: number; y: number; age: number; size: number; turn: number }
export interface Bit { active: boolean; x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; color: string; spark: boolean;
  /** Dust: drifts and spreads instead of falling. */
  puff: boolean }
export interface Pop { active: boolean; x: number; y: number; age: number; value: number; name: ItemKind | null }

interface Crossing {
  at: number;
  /** World seconds, either side of `at`, during which it shares the dino's column. */
  half: number;
  height: number;
  speed: number;
  /** busy: nothing to do, but nothing else may happen either (springs, portals). */
  mode: "jump" | "land" | "busy";
  /** World seconds needed either side to take off, land and settle. */
  before: number; after: number;
  owner: Enemy | Prop | null;
  /** Hopped onto by itself, even while a person is playing. */
  step: boolean;
}

const pool = <T,>(count: number, make: () => T): T[] => Array.from({ length: count }, make);
const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (value: number) => { const v = clamp(value); return v * v * (3 - 2 * v); };
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
const forceFor = (height: number) => Math.sqrt(2 * GRAVITY * height);

export interface WorldOptions {
  weapon: WeaponSpec;
  onShot?: () => void;
  /** A person has beaten the best score. */
  onBest?: (score: number) => void;
  random?: () => number;
  /** Tests only: shows that everything can be avoided without firing. */
  unarmed?: boolean;
}

export class DinoWorld {
  layout!: Layout;
  t = 0;
  pace = 1;
  entrance = 0;
  petClock = 0;

  dino: Runner = { y: 0, vy: 0, air: false };
  pet: Runner = { y: 0, vy: 0, air: false };
  /** The drawn frame shown now, and how the weapon is held: see frames.ts and rig.ts. */
  frame: number = MOVES.run[0]; aimed = 0; stance = 0;
  /** The gripping hand on screen, and the direction of the barrel. */
  hold = { x: 0, y: 0, angle: 0 };
  /** Where in its stride the dino is, 0 to 1. The near foot lands at 0, the far one at a half. */
  stride = 0;
  /** The pet's drawn frame and its own stride: shorter legs, quicker steps. */
  petFrame: number = PET_MOVES.idle[0];
  petStride = 0;
  aim = REST_AIM; recoil = 0; spark = 0; sparkSize = 1;

  hearts = MAX_HEARTS; score = 0; best = 0;
  /** This run belongs to a person, so its score can become the best one. */
  mine = false;
  /** The run that has just ended set a new best score. */
  record = false;
  /** Seconds left of each power-up, of the portal's bonus, and of its flash. */
  shield = 0; boost = 0; bonus = 0; warp = 0;
  /** Seconds left of not being hurt again, and of the pause between runs. */
  safe = 0; over = 0;
  /** What drives difficulty: seconds played, adjusted for how it is going. */
  heat = 0; stage = 0;
  /** Seconds since a person last jumped. */
  idle = Infinity;
  /** Seconds since the last hit. */
  streak = 0;
  stats = { hurt: 0, kills: 0, runs: 0, spawned: {} as Record<string, number>, taken: {} as Record<string, number>, hurtBy: {} as Record<string, number> };

  // Everything lives in fixed pools: nothing is allocated while playing.
  enemies = pool<Enemy>(24, () => ({
    active: false, kind: "bird", serial: 0, x: 0, y: 0, w: 0, h: 0, baseY: 0, strikeY: 0, fromX: 0, fromY: 0,
    phase: "approach", age: 0, clock: 0, engageX: 0, at: 0, seen: 0, fireAt: 0, hits: 0, committed: 0,
    jolt: 0, flash: 0, turn: 0, seed: 0, curled: false, charge: 0, shotsAt: [], touched: false, own: 0, twin: null,
  }));
  props = pool<Prop>(40, () => ({
    active: false, kind: "rockSmall", at: 0, x: 0, w: 0, h: 0, lift: 0, ridden: false, touched: false, used: false, since: -1,
  }));
  items = pool<Item>(64, () => ({ active: false, kind: "coin", at: 0, x: 0, y: 0, seed: 0 }));
  shots = pool<Shot>(28, () => ({ active: false, x: 0, y: 0, angle: 0, target: this.enemies[0], serial: 0, offX: 0, offY: 0, age: 0 }));
  bolts = pool<Bolt>(6, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, age: 0 }));
  glows = pool<Glow>(12, () => ({ active: false, x: 0, y: 0, age: 0, size: 1, turn: 0 }));
  bits = pool<Bit>(300, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 1, size: 1, color: DUST, spark: false, puff: false }));
  pops = pool<Pop>(6, () => ({ active: false, x: 0, y: 0, age: 0, value: 0, name: null }));

  /** Fewer particles, for machines that are struggling. */
  calm = false;
  /** Colours sampled from each creature, so it falls apart into its own pixels. */
  palette: Partial<Record<SpriteName, string[]>> = {};

  private options: WorldOptions;
  private random: () => number;
  private crossings: Crossing[] = [];
  private burst: { target: Enemy; serial: number; left: number; wait: number } | null = null;
  private cooldown = 0;
  /** Any rounds still in the air. */
  private firing = false;
  private serial = 0;
  private cursor = { bit: 0, glow: 0, pop: 0 };
  private trail = 0;
  private sparkle = 0;
  private buffered = 0;
  private stun = 0;
  private ledge = 0;
  private airborne = 0;
  /** The second jump has been used, or is not on offer (thrown by a spring). */
  private doubled = false;
  private landed = 0;
  private petLanded = 0;
  private flinch = 0;
  private crouch = false;
  /** World time from which the next beat may ask for a jump. */
  private freeFrom = 0;
  /** Objects appear at or beyond this x: just off the right edge, once a run is going. */
  private edge = 0;
  private powerIn = 0;
  /** A flyer waiting for the dinosaurs to be gone. */
  private due: "air" | "flock" | null = null;
  private script: Beat[] = [];
  private credit: Record<string, number> = {};

  constructor(options: WorldOptions) {
    this.options = options;
    this.random = options.random ?? Math.random;
  }

  // ── Geometry ──────────────────────────────────────────────────────────────
  width(name: SpriteName) { return (ATLAS[name].w * this.layout.px) / 2; }
  height(name: SpriteName) { return (ATLAS[name].h * this.layout.px) / 2; }
  /** The column the dino runs in, once it has arrived. */
  get column() { return this.layout.rest + this.layout.dinoW * 0.5; }
  /** Half the width of the dino that can be touched. */
  get reach() { return this.layout.dinoW * 0.17; }
  get dinoX() {
    const eased = 1 - (1 - this.entrance) ** 3;
    return this.layout.rest - (1 - eased) * (this.layout.rest + this.layout.dinoW);
  }
  get petX() { return this.dinoX - this.layout.petW - this.layout.px * 10; }
  /** Nobody is playing: the dino jumps by itself. */
  get auto() { return this.idle >= HANDOVER; }
  private get level() { return clamp(this.stage / 3); }
  /** Phones show less of the road ahead, so they speed up less. */
  private get rise() { return PACE_RISE * (this.layout.W < 900 ? 0.65 : this.layout.inline ? 0.8 : 1); }
  private get basePace() { return FIRST_PACE + this.rise * this.level; }
  /** The fastest the world could be running by then: further into the run, and boosted. */
  private quickest(at: number) { return (FIRST_PACE + this.rise * clamp(this.level + Math.max(0, at - this.t) * 0.011)) * BOOST; }
  /** A visitor's own speed. Runners and divers are held back a little where there is less warning. */
  private own(kind: EnemyKind) {
    const { speed, move } = ENEMIES[kind];
    return move === "turret" || move === "hover" ? speed : speed * clamp(this.layout.W / 1200, 0.7, 1);
  }
  private between(min: number, max: number) { return min + this.random() * (max - min); }

  setLayout(layout: Layout) {
    const old = this.layout;
    this.layout = layout;
    const same = old && old.inline === layout.inline && Math.abs(old.W - layout.W) < 2 && Math.abs(old.ground - layout.ground) < 2
      && old.px === layout.px && Math.abs(old.rest - layout.rest) < 2;
    if (same) return;
    // Arrival times were worked out for the old size, so start the scene afresh.
    this.clear();
    this.prepareRun();
  }

  // ── Runs ──────────────────────────────────────────────────────────────────
  private clear() {
    for (const list of [this.enemies, this.props, this.items, this.shots, this.bolts]) {
      for (const thing of list) thing.active = false;
    }
    this.crossings.length = 0;
    this.burst = null;
  }

  private prepareRun() {
    this.edge = this.layout.W + 30;
    this.powerIn = 9; this.due = null;
    this.freeFrom = this.t + 1.9;
    // The first few beats are fixed: dinosaurs from the very start.
    this.script = ["ground", "ground", "combo", "ground", "hurdle", "air"];
    this.fillScreen();
  }

  /** Sets the whole scene at once: a new run, or the far side of a portal. */
  private fillScreen() {
    const { W } = this.layout;
    this.edge = this.column + Math.min(420, W * 0.35);
    this.direct(0);
    this.edge = W + 30;
  }

  private endRun() {
    this.over = 2.6;
    this.record = this.mine && this.score > this.best;
    this.bank();
    for (const e of this.enemies) if (e.active) this.dissolve(e);
    for (const list of [this.enemies, this.bolts, this.shots]) for (const thing of list) thing.active = false;
    this.crossings.length = 0;
    this.burst = null;
    this.shield = this.boost = this.bonus = 0;
  }

  /** Only runs a person played count: the autopilot would always win. */
  private bank() {
    if (!this.mine || this.score <= this.best) return;
    this.best = Math.floor(this.score);
    this.options.onBest?.(this.best);
  }

  private newRun() {
    for (const p of this.props) {
      if (p.active && p.x > 0 && p.x < this.layout.W) this.puff(p.x, this.layout.ground - p.h / 2, DUST, 5);
    }
    this.clear();
    this.hearts = MAX_HEARTS;
    this.score = this.heat = this.stage = this.streak = this.over = 0;
    this.safe = 1.5;
    this.stats.runs++;
    this.prepareRun();
  }

  // ── Jumping ───────────────────────────────────────────────────────────────
  /** A person asked for a jump. It is as high as the hurdle ahead calls for. */
  jump() {
    if (this.over > 0 || this.entrance < 1) return;
    if (!this.mine) {
      // Taking over from the autopilot starts a run of one's own.
      this.mine = true;
      this.score = 0; this.hearts = MAX_HEARTS; this.streak = 0;
      this.heat = Math.min(this.heat, 10);
      this.safe = Math.max(this.safe, 0.8);
    }
    this.idle = 0;
    if (this.dino.air && !(this.ledge > 0 && this.dino.vy >= 0)) {
      // Moments before landing the press is meant for the next jump.
      if (this.doubled || this.untilLanding() < BUFFER) this.buffered = BUFFER; else this.jumpAgain();
      return;
    }
    this.dino.air = false; this.ledge = this.buffered = 0;
    const next = this.nextCrossing(0);
    let force = TAP_JUMP;
    if (next?.mode === "jump" && (next.at - this.t) / this.pace < 0.75) {
      // Up to a tenth of a second early or late still clears it.
      force = clamp(this.jumpForce(next, 0.1), TAP_JUMP, MAX_JUMP);
    }
    this.leap(this.dino, force);
  }

  /** Seconds until the dino touches down, if nothing else is pressed. */
  private untilLanding() {
    const { y, vy } = this.dino, height = -y - Math.max(0, this.footing(this.column, -y));
    return (Math.sqrt(Math.max(0, vy * vy + 2 * GRAVITY * height)) - vy) / GRAVITY;
  }

  /** Once per jump: another push off thin air, never out of the top of the scene. */
  private jumpAgain() {
    const { ground, dinoH } = this.layout, { dino } = this;
    const room = Math.max(12, ground - dinoH * 0.95 + dino.y);
    this.doubled = true;
    this.airborne = 0;
    dino.vy = Math.min(dino.vy, -Math.min(AIR_JUMP + Math.max(0, -dino.vy) * 0.5, forceFor(room)));
    this.kickUp(8, 1, 0);
  }

  private leap(runner: Runner, force: number) {
    if (runner.air) return;
    runner.air = true;
    runner.vy = -force;
    if (runner === this.dino) { this.doubled = false; this.kickUp(5, 0.8, -1); }
  }

  private jumpForce(c: Crossing, margin = 0.03, pace = Math.max(this.pace, 0.4)) {
    const half = c.half / pace + margin;
    return forceFor(c.height + 8 + 0.5 * GRAVITY * half * half);
  }

  /** The jump that comes down onto something this high, and how long it takes. */
  private landing(height: number) {
    const force = forceFor(height + 40);
    return { force, time: (force + Math.sqrt(force * force - 2 * GRAVITY * height)) / GRAVITY };
  }

  private nextCrossing(lag: number): Crossing | null {
    let next: Crossing | null = null, soonest = Infinity;
    for (const c of this.crossings) {
      const at = c.at + lag / c.speed;
      if (at > this.t && at < soonest) { next = c; soonest = at; }
    }
    return next;
  }

  /** Jumps so the top of the arc lands over the object, with just enough height. */
  private steer(runner: Runner, lag: number) {
    if (runner.air) return;
    const c = this.nextCrossing(lag), dino = runner === this.dino;
    if (!c) return;
    if (dino && (c.mode === "busy" || (!this.auto && !c.step))) return;
    const wait = (c.at + lag / c.speed - this.t) / Math.max(this.pace, 0.4);
    if (c.mode === "land") {
      const { force, time } = this.landing(c.height);
      if (wait <= time) this.leap(runner, force); else if (dino) this.crouch = wait <= time + 0.07;
    } else {
      const force = this.jumpForce(c);
      if (wait <= force / GRAVITY) this.leap(runner, force); else if (dino) this.crouch = wait <= force / GRAVITY + 0.07;
    }
  }

  /** Height of whatever a runner at `x` would stand on. -1 over a gap. */
  private footing(x: number, feet: number) {
    let floor = 0;
    for (const p of this.props) {
      if (!p.active) continue;
      const spec = PROPS[p.kind], box = spec.boxes[0];
      if (spec.type === "gap") {
        const start = p.x - p.w / 2;
        if (floor === 0 && x > start + p.w * box[0] + 3 && x < start + p.w * box[2] - 3) floor = -1;
      } else if (spec.top && Math.abs(p.x - x) < p.w / 2 + 3) {
        const top = p.lift + p.h * (1 - box[1]);
        if (feet >= top - 7 && top > floor) floor = top;
      }
    }
    return floor;
  }

  private move(runner: Runner, centre: number, feet: number, dt: number) {
    const height = -runner.y;
    if (!runner.air) {
      const floor = this.footing(centre, height);
      if (floor < 0) {
        if (runner === this.dino) this.hurt(1, "gap");
        this.leap(runner, 430); // scrambles out
      } else if (floor < height - 1) {
        runner.air = true;
        runner.vy = 0;
        if (runner === this.dino) { this.ledge = LEDGE; this.doubled = false; }
      } else {
        runner.y = -floor;
      }
    }
    if (!runner.air) return;
    runner.y += runner.vy * dt + 0.5 * GRAVITY * dt * dt;
    runner.vy += GRAVITY * dt;
    if (runner.vy < 0) return;
    const floor = Math.max(0, this.footing(centre, height));
    if (-runner.y > floor) return;
    const speed = runner.vy;
    runner.y = -floor; runner.vy = 0; runner.air = false;
    if (runner === this.dino) {
      this.landed = LANDING;
      this.stride = 0.1; // carries on from the foot that is down
      this.kickUp(7, Math.min(1.3, speed / 600), 0);
      return;
    }
    this.petLanded = LANDING;
    this.petStride = 0.1;
    this.dust(centre - feet * 0.3, this.layout.ground - floor - 2, -58, 0.8);
    this.dust(centre + feet * 0.3, this.layout.ground - floor - 2, -2, 0.8);
  }

  // ── Effects ───────────────────────────────────────────────────────────────
  private bit(x: number, y: number, vx: number, vy: number, life: number, size: number, color: string, spark = false) {
    const b = this.bits[this.cursor.bit];
    this.cursor.bit = (this.cursor.bit + 1) % this.bits.length;
    b.active = true; b.x = x; b.y = y; b.vx = vx; b.vy = vy;
    b.age = 0; b.life = life; b.size = size; b.color = color; b.spark = spark; b.puff = false;
  }

  /** One small puff off the ground, carried backwards. */
  private dust(x: number, y: number, vx: number, strength: number) {
    this.bit(x, y, vx, -this.between(12, 44) * strength, this.between(0.38, 0.7), this.layout.px * this.between(1.3, 2.7) * strength, DUSTS[Math.floor(this.random() * 3)]);
    this.bits[(this.cursor.bit || this.bits.length) - 1].puff = true;
  }

  /** Dust from both feet: pushing off throws it back, landing throws it out to both sides. */
  private kickUp(count: number, strength: number, way: number) {
    const { ground, dinoH } = this.layout, k = dinoH / TALL, body = BODIES[this.skin], y = ground + this.dino.y - 2;
    for (let i = this.calm ? 3 : 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      this.dust(this.dinoX + (i % 2 ? body.far + 14 : body.near) * k, y, (way || side) * this.between(20, 75) * strength - 25, strength);
    }
  }

  private get skin() { return this.layout.skin ?? 0; }

  /** Runs the legs, and raises dust behind the heel as each foot pushes off. */
  private stepLegs(dt: number) {
    if (this.dino.air || this.over > 0) return;
    const { ground, dinoH } = this.layout, body = BODIES[this.skin], before = this.stride;
    this.stride = (before + dt * Math.min(this.pace, 2.1) * STRIDES * body.cadence) % 1;
    if (this.landed > 0 || this.pace < 0.25) return;
    // The near foot leaves the ground at about 0.44 of the stride, the far one half a stride later.
    const near = passed(before, this.stride, PUSH_OFF), far = passed(before, this.stride, (PUSH_OFF + 0.5) % 1);
    if (!near && !far) return;
    const x = this.dinoX + ((near ? body.near : body.far) - HEEL) * (dinoH / TALL), y = ground + this.dino.y - 2;
    // A cloud from every push-off: several puffs, all behind the heel and thrown back, away from the legs.
    const force = clamp(0.65 + 0.4 * this.pace, 0.75, 1.4), count = this.calm ? 2 : this.pace > 1.5 ? 7 : 6;
    for (let i = 0; i < count; i++) this.dust(x - i * 3 - this.between(0, 3), y, -this.between(40, 110) * this.pace, force * this.between(0.8, 1.15));
  }

  /** Runs the pet's legs and picks its frame; a little dust at each footfall. */
  private stepPet(dt: number) {
    const { pet } = this, P = PET_MOVES;
    this.petLanded -= dt;
    if (pet.air) { this.petFrame = pet.vy < -190 ? P.rise[0] : pet.vy < 210 ? P.air[0] : P.fall[0]; return; }
    if (this.petLanded > 0) { this.petFrame = P.land[0]; return; }
    if (this.pace < 0.25) { this.petFrame = P.idle[0]; return; }
    const before = this.petStride;
    this.petStride = (before + dt * Math.min(this.pace, 2.1) * STRIDES * PET_CADENCE) % 1;
    this.petFrame = P.run[Math.floor(this.petStride * 8) % 8];
    if (!passed(before, this.petStride, PUSH_OFF) && !passed(before, this.petStride, (PUSH_OFF + 0.5) % 1)) return;
    // Behind the hind heels, thrown back: the legs stay in view.
    const { ground, petW } = this.layout, x = this.petX + petW * 0.1;
    for (let i = 0, n = this.calm ? 1 : 4; i < n; i++) this.dust(x - i * 3 - this.between(0, 2), ground + pet.y - 2, -this.between(35, 85) * this.pace, 0.85 * this.between(0.8, 1.15));
  }

  /** Stands at ease: the one picture shown with reduced motion. */
  stand() {
    this.pace = 0;
    this.pose();
    this.grip();
    this.stepPet(0);
  }

  /** Chooses the drawn frame for what the dino is doing. */
  private pose() {
    const { dino } = this, S = MOVES;
    if (this.over > 0) {
      const since = 2.6 - this.over;
      this.frame = S.death[since < 0.13 ? 0 : since < 0.27 ? 1 : since < 0.37 ? 2 : 3];
    } else if (dino.air) {
      // The spring of the jump is over within three frames, so a tap still answers at once.
      this.frame = this.flinch > 0 ? S.hit[0] : dino.vy < 0 && this.airborne < 0.045 ? S.prep[0] : dino.vy < -190 ? S.rise[0] : dino.vy < 210 ? S.air[0] : S.fall[0];
    } else if (this.flinch > 0) this.frame = S.hit[0];
    else if (this.crouch) this.frame = S.prep[0];
    else if (this.landed > 0) this.frame = S.land[this.landed > LANDING * 0.5 ? 0 : 1];
    else if (this.pace < 0.25) this.frame = S.idle[Math.floor(this.petClock * 2.5) % 2];
    else this.frame = (this.recoil > this.options.weapon.recoil * 0.22 ? S.shoot : S.run)[Math.floor(this.stride * 8) % 8];
  }

  /** Puts the weapon in the hands of the current frame. */
  private grip() {
    const { weapon } = this.options, { dinoH, ground } = this.layout, k = dinoH / TALL, pull = this.recoil / weapon.recoil;
    this.aimed = aimIndex(this.aim);
    this.stance = pull > 0.62 ? 3 : pull > 0.22 ? 2 : this.dino.air ? 0 : Math.floor(this.stride * 4) % 2;
    const [x, y] = BODIES[this.skin].joints[this.frame], hold = holdAt(this.skin, weapon, this.aimed, this.stance, this.hold);
    hold.x = this.dinoX + (x + hold.x) * k;
    hold.y = ground + this.dino.y + (y + hold.y - FRAME.sole) * k;
  }

  private puff(x: number, y: number, color: string, count: number, spark = false) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + this.random(), speed = this.between(30, 90);
      this.bit(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed - 30, this.between(0.3, 0.6), this.layout.px * this.between(1, 1.8), color, spark);
    }
  }

  private explode(x: number, y: number) {
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      this.bit(x, y, Math.cos(angle) * this.between(60, 150), Math.sin(angle) * this.between(60, 150) - 40, this.between(0.3, 0.6), this.layout.px * this.between(1.2, 2.2), EMBER[i % 3]);
    }
  }

  private glow(x: number, y: number, size: number) {
    const g = this.glows[this.cursor.glow];
    this.cursor.glow = (this.cursor.glow + 1) % this.glows.length;
    g.active = true; g.x = x; g.y = y; g.age = 0; g.size = size; g.turn = this.random() * 0.8;
  }

  /** The creature drifts apart into its own pixels, with plasma among them. */
  private dissolve(e: Enemy) {
    const colors = this.palette[e.kind] ?? [DUST], { px } = this.layout;
    const count = Math.min(34, 18 + Math.round((e.w * e.h) / 260)) * (this.calm ? 0.4 : 1);
    for (let i = 0; i < count; i++) {
      const u = this.random() - 0.5, v = this.random() - 0.5, spark = i % 3 === 0;
      this.bit(
        e.x + u * e.w * 0.85, e.y + v * e.h * 0.85,
        // Outwards from the middle, nudged along by the shot.
        u * 110 + this.between(5, 40), v * 80 - this.between(20, 60),
        this.between(0.45, 0.9), px * (spark ? this.between(0.9, 1.5) : this.between(1.1, 2)),
        spark ? PLASMA[1 + (i % 2)] : colors[Math.floor(this.random() * colors.length)], spark,
      );
    }
  }

  private earn(points: number, x: number, y: number, name: ItemKind | null = null) {
    if (!points) return;
    const value = this.boost > 0 ? points * 2 : points;
    this.score += value;
    const p = this.pops[this.cursor.pop];
    this.cursor.pop = (this.cursor.pop + 1) % this.pops.length;
    p.active = true; p.x = x; p.y = y; p.age = 0; p.value = value; p.name = name;
  }

  // ── Bookings ──────────────────────────────────────────────────────────────
  private crossing(at: number, halfWidth: number, height: number, speed: number, mode: Crossing["mode"], step = false): Crossing {
    const c: Crossing = { at, half: (this.reach + halfWidth) / speed, height, speed, mode, before: 0, after: 0, owner: null, step };
    // Assume the run has sped up and a boost is on: that leaves the least time.
    const pace = this.quickest(at);
    if (mode === "land") {
      c.before = this.landing(height).time * pace;
      c.after = halfWidth / speed + 0.22 * pace;
    } else {
      c.before = c.after = (this.jumpForce(c, 0.03, pace) / GRAVITY) * pace;
    }
    return c;
  }

  /** Is there time to land from the last jump before each of these, and for the next? */
  private fits(list: Crossing[]) {
    const early = (a: Crossing, b: Crossing) =>
      b.at - b.before < a.at + a.after + RECOVERY * this.quickest(b.at) - 1e-6;
    for (const a of list) {
      if (a.mode === "jump" && this.jumpForce(a, 0.03, FIRST_PACE * EASE_OFF) > MAX_JUMP) return false;
      if (a.at - a.before < this.t + 0.5 * this.basePace) return false; // time to react
      for (const b of this.crossings) if (a.at < b.at ? early(a, b) : early(b, a)) return false;
      for (const b of list) if (b !== a && b.at > a.at && early(a, b)) return false;
    }
    return true;
  }

  private book(list: Crossing[], owner: Enemy | Prop) {
    for (const c of list) { c.owner = owner; this.crossings.push(c); }
  }

  private release(e: Enemy) {
    const twin = e.twin?.active && e.twin.twin === e && e.twin.flash <= 0 ? e.twin : null;
    for (let i = this.crossings.length - 1; i >= 0; i--) {
      if (this.crossings[i].owner !== e) continue;
      if (twin) this.crossings[i].owner = twin; else this.crossings.splice(i, 1);
    }
    e.twin = null;
  }

  // ── Obstacles, platforms and collectibles ─────────────────────────────────
  private free<T extends { active: boolean }>(list: T[]) { return list.find((thing) => !thing.active); }
  private count(name: string) { this.stats.spawned[name] = (this.stats.spawned[name] ?? 0) + 1; }

  private propCrossings(kind: PropKind, at: number): Crossing[] {
    const spec = PROPS[kind], w = this.width(kind), h = this.height(kind);
    if (kind === "laser") {
      // Room for the beam as well as the post, whether or not it is lit.
      return [this.crossing(at - this.beam / 2 / GROUND_SPEED, (w + this.beam) / 2, h, GROUND_SPEED, "jump")];
    }
    if (kind === "platform" || kind === "movingPlatform" || spec.type === "step") {
      return [this.crossing(at, w / 2, h * (1 - spec.boxes[0][1]), GROUND_SPEED, "land", spec.type === "step")];
    }
    if (spec.type === "spring" || spec.type === "portal") {
      const c = this.crossing(at, w / 2, spec.type === "spring" ? h : 0, GROUND_SPEED, "busy");
      c.before = 0.4;
      // Up, along the hanging plank and back down again.
      c.after = spec.type === "spring" ? 1.5 * this.quickest(at) : 0.6;
      return [c];
    }
    if (spec.type === "gap") {
      const [left, , right] = spec.boxes[0];
      return [this.crossing(at, ((right - left) * w) / 2, 0, GROUND_SPEED, "jump")];
    }
    return [this.crossing(at, w / 2, h, GROUND_SPEED, "jump")];
  }

  /** How far a laser's beam reaches in front of its post. */
  get beam() { return this.layout.px * 20; }
  /** 0 off, below 1 warming up, 1 on. It is always lit when it reaches the dino. */
  beamPower(p: Prop) {
    const phase = this.t - p.at;
    const cycle = phase < -2.6 ? ((phase + 2.6) % 3.4) + 0.8 : phase; // earlier blinks
    if (cycle > 0.25 || cycle < -2.6) return 0;
    return cycle < -1.7 ? clamp((cycle + 2.6) / 0.9, 0.05, 0.95) : 1;
  }

  private placeProp(kind: PropKind, at: number, lift = 0) {
    const p = this.free(this.props);
    if (!p) return null;
    p.active = true; p.kind = kind; p.at = at; p.lift = lift;
    p.w = this.width(kind); p.h = this.height(kind);
    p.ridden = p.touched = p.used = false; p.since = -1;
    p.x = this.propX(p);
    this.count(kind);
    return p;
  }

  /** Adds a prop that reaches the dino at world time `at`, if that is fair. */
  addProp(kind: PropKind, at = this.entryTime(kind)): Prop | null {
    const list = this.propCrossings(kind, at);
    if (!this.fits(list)) return null;
    const p = this.placeProp(kind, at);
    if (!p) return null;
    this.book(list, p);
    if (kind === "spring") {
      // A plank hangs where the bounce comes down.
      const top = this.layout.px * 48, start = this.height("spring") * 0.9;
      const drop = (SPRING_JUMP + Math.sqrt(SPRING_JUMP ** 2 - 2 * GRAVITY * (top - start))) / GRAVITY;
      const landing = at + (drop * this.quickest(at)) / BOOST + 0.05;
      this.placeProp("hanging", landing, top - this.height("hanging") * (1 - PROPS.hanging.boxes[0][1]));
      for (let i = -1; i <= 1; i++) this.addItem(i ? "coin" : "gem", landing + i * 0.16, top + this.layout.px * 9);
    }
    return p;
  }

  /** Moves an arrival back until its first take-off is no earlier than `from`. */
  private after(from: number, at: number, plan: (at: number) => Crossing[]) {
    let list = plan(at);
    for (let i = 0; i < 3; i++) {
      const late = from - Math.min(...list.map((c) => c.at - c.before));
      if (late <= 0) break;
      at += late + 1e-4;
      list = plan(at);
    }
    return list;
  }

  /** Two or three hurdles side by side, cleared together. */
  addCombo(kinds: PropKind[], from = 0): Prop | null {
    const gap = this.layout.px * 1.5, widths = kinds.map((kind) => this.width(kind));
    const total = widths.reduce((sum, w) => sum + w, 0) + gap * (kinds.length - 1);
    const shift = (total - widths[0]) / 2 / GROUND_SPEED; // from the first one's middle to that of the whole
    const height = Math.max(...kinds.map((kind) => this.height(kind)));
    const list = this.after(from, this.entryTime(kinds[0]) + shift, (at) => [this.crossing(at, total / 2, height, GROUND_SPEED, "jump")]);
    if (!this.fits(list)) return null;
    let at = list[0].at - shift, first: Prop | null = null;
    for (let i = 0; i < kinds.length; i++) {
      const p = this.placeProp(kinds[i], at);
      if (!p) break;
      first ??= p;
      at += ((widths[i] + (widths[i + 1] ?? 0)) / 2 + gap) / GROUND_SPEED;
    }
    if (first) this.book(list, first);
    return first;
  }

  /** When something that enters at the right edge now will reach the dino. */
  private entryTime(name: SpriteName) {
    return this.t + (this.edge + this.width(name) / 2 - this.column) / GROUND_SPEED;
  }

  private propX(p: Prop) {
    let x = this.column + (p.at - this.t) * GROUND_SPEED;
    // Slides back and forth, and is back in place as it reaches the dino.
    if (p.kind === "movingPlatform") x += this.layout.px * 9 * (1 - Math.cos(2 * (this.t - p.at)));
    if (p.kind === "hanging") x += this.layout.px * 2 * Math.sin(2 * (this.t - p.at));
    return x;
  }

  addItem(kind: ItemKind, at = this.entryTime(kind), height = this.layout.px * 13): Item | null {
    const item = this.free(this.items);
    if (!item) return null;
    item.active = true; item.kind = kind; item.at = at; item.seed = this.random() * 6;
    item.y = this.layout.ground - height;
    item.x = this.column + (at - this.t) * GROUND_SPEED;
    return item;
  }

  // ── Visitors ──────────────────────────────────────────────────────────────
  /** Adds a visitor that asks for its first jump at `from`, or as soon as it can get here. */
  addEnemy(kind: EnemyKind, from = 0, twin: EnemyKind | null = null): Enemy | null {
    const e = this.free(this.enemies);
    if (!e) return null;
    const { W, ground, px, rest } = this.layout;
    const spec = ENEMIES[kind], column = this.column, own = this.own(kind);
    const w = this.width(kind), h = this.height(kind), edge = this.edge + w / 2;
    const halfWidth = ((spec.box[2] - spec.box[0]) * w) / 2, tall = h * (1 - spec.box[1]);
    const flies = spec.move === "swoop" || spec.move === "zigzag" || spec.move === "hover";
    const speed = flies ? own : GROUND_SPEED + own;
    const strikeY = ground - h / 2 - px * 4;
    // How high flyers travel, in art pixels above the ground.
    const lane = (low: number, high: number) => Math.max((this.layout.ceiling ?? 8) + h / 2, ground - px * this.between(low, high));
    let baseY = ground - h / 2, engageX = Math.min(rest + 560, W * 0.75);
    // It comes in at `approach`; from engageX on it needs `tail` seconds more.
    let approach = speed, tail = (engageX - column) / speed;
    // A twin runs right behind, at the same speed.
    const behind = twin ? (w + this.width(twin)) * 0.42 : 0;
    const height = twin ? Math.max(tall, this.height(twin)) : tall;
    let plan = (at: number) => [this.crossing(at + behind / 2 / speed, halfWidth + behind / 2, height, speed, "jump")];
    let shots = (at: number): number[] => { void at; return []; };

    switch (spec.move) {
      case "bounce":
        // It is still a little off the ground at the edges.
        plan = (at) => [this.crossing(at, halfWidth, tall + px * 7, speed, "jump")];
        break;
      case "charge":
        approach = GROUND_SPEED + 40;
        tail = 0.8 + (engageX - 0.8 * GROUND_SPEED - column) / speed;
        break;
      case "swoop":
        baseY = lane(82, 116);
        engageX = Math.max(W * this.between(0.4, 0.52), column + 330);
        approach = APPROACH;
        tail = WINDUP + (engageX - 34 - column) / speed;
        plan = (at) => [this.crossing(at, halfWidth, tall + px * 4, speed, "jump")];
        break;
      case "zigzag":
        baseY = lane(62, 82);
        engageX = Math.max(W * this.between(0.42, 0.55), column + 330);
        approach = APPROACH;
        tail = (engageX - column) / speed;
        plan = (at) => [this.crossing(at, halfWidth, tall + px * 6, speed, "jump")];
        break;
      case "hover": {
        baseY = lane(84, 104);
        engageX = Math.min(Math.max(W * 0.37, column + 300), column + 520);
        approach = 230;
        const flight = Math.hypot(engageX - column, ground - px * 7 - baseY - h * 0.4) / speed;
        tail = 1 + flight;
        // A second shot once the run is well under way, a jump later.
        const pair = this.stage > 1.9, shot = (at: number) => this.crossing(at, px * 3, px * 17, (engageX - column) / flight, "jump");
        const apart = (at: number) => { const c = shot(at); return c.before + c.after + (RECOVERY + 0.12) * this.quickest(at + 3); };
        plan = (at) => (pair ? [shot(at), shot(at + apart(at))] : [shot(at)]);
        shots = (at) => plan(at).map((c) => c.at - flight);
        break;
      }
      case "turret": {
        // A warning, one shot along the ground, then the turret itself. The
        // shot covers the same ground faster, so it pulls ahead.
        approach = GROUND_SPEED;
        const lead = (at: number) => {
          const own = this.crossing(at, halfWidth, tall, GROUND_SPEED, "jump"), shot = this.crossing(at, px * 3, h * 0.85, speed, "jump");
          const apart = shot.after + own.before + RECOVERY * this.quickest(at) + 0.1;
          const early = (apart + w / 2 / speed) / (1 - GROUND_SPEED / speed);
          return { own, shot, early };
        };
        tail = lead(this.t + 12).early;
        engageX = column + tail * GROUND_SPEED;
        if (engageX > W - w) return null;
        plan = (at) => {
          const { own, shot, early } = lead(at);
          shot.at = at - early + (early * GROUND_SPEED - w / 2) / speed;
          return [shot, own];
        };
        shots = (at) => [at - lead(at).early];
        engageX = Math.min(rest + 560, W * 0.75);
      }
    }
    const list = this.after(from, this.t + Math.max(0, edge - engageX) / approach + tail, plan);
    // The last crossing is its own arrival, except for a drone, which only shoots.
    const at = (spec.move === "hover" ? list[0] : list[list.length - 1]).at - behind / 2 / speed;
    const x = spec.move === "turret" ? column + GROUND_SPEED * (at - this.t) : engageX + approach * (at - tail - this.t);
    const shotsAt = shots(at);
    if (!this.fits(list)) return null;

    e.active = true; e.kind = kind; e.serial = ++this.serial; e.phase = "approach";
    e.x = x; e.y = e.baseY = baseY; e.w = w; e.h = h; e.strikeY = strikeY;
    e.engageX = engageX; e.at = at; e.shotsAt = shotsAt; e.seed = this.random() * 6;
    e.age = e.clock = e.seen = e.hits = e.committed = e.jolt = e.flash = e.turn = e.charge = 0;
    e.curled = e.touched = false; e.own = own; e.twin = null;
    // Let a visitor show what it does first. Automatic weapons open up a little
    // sooner, as they need longer.
    const { rounds, interval } = this.options.weapon;
    const patience = spec.health > 1 ? 0.1 : spec.move === "swoop" ? WINDUP + this.between(0.2, 0.7) : this.between(0.15, 0.6);
    e.fireAt = Math.max(0.05, patience - rounds * interval * 0.6);
    this.book(list, e);
    this.count(kind);
    if (twin) this.pairUp(e, twin, behind);
    return e;
  }

  private pairUp(leader: Enemy, kind: EnemyKind, behind: number) {
    const e = this.free(this.enemies);
    if (!e) return;
    const w = this.width(kind), h = this.height(kind);
    Object.assign(e, leader, { kind, serial: ++this.serial, w, h, twin: leader, shotsAt: [], seed: this.random() * 6 });
    e.x = leader.x + behind; e.y = e.baseY = this.layout.ground - h / 2; e.strikeY = e.baseY;
    e.at = leader.at + behind / (GROUND_SPEED + leader.own); e.age = 0.17;
    leader.twin = e;
    this.count(kind);
  }

  // ── The director: what appears, and when ──────────────────────────────────
  /**
   * Draws from a deck. Every card gains credit each time and the richest is
   * played, so all of them come round in proportion to their weight, rare ones
   * included, and the same one is not dealt twice running. Chance only shuffles
   * the order.
   */
  private deal<K extends string>(deck: string, kinds: readonly K[], spec: (kind: K) => { weight: number; stage: Stage }): K | null {
    let best: K | null = null, richest = -Infinity, total = 0;
    for (const kind of kinds) {
      const { weight, stage: [from, full] } = spec(kind);
      if (this.stage < from) continue;
      const share = full <= from ? 1 : mix(0.35, 1, smooth((this.stage - from) / (full - from)));
      const gain = weight * share * this.between(0.4, 1.6), key = `${deck}.${kind}`;
      // New arrivals go to the front of the queue.
      const credit = (this.credit[key] ?? 6) + gain;
      this.credit[key] = credit;
      total += gain;
      if (credit > richest) { richest = credit; best = kind; }
    }
    if (best) this.credit[`${deck}.${best}`] = Math.min(richest - total, 0);
    return best;
  }

  private dealEnemy(deck: string, kinds: readonly EnemyKind[]) { return this.deal(deck, kinds, (kind) => ENEMIES[kind]); }
  private dealProp(deck: string, kinds: readonly PropKind[]) { return this.deal(deck, kinds, (kind) => PROPS[kind]); }

  private propAfter(kind: PropKind, from: number) {
    const list = this.after(from, this.entryTime(kind), (at) => this.propCrossings(kind, at));
    const at = kind === "laser" ? list[0].at + this.beam / 2 / GROUND_SPEED : list[0].at;
    const p = this.addProp(kind, at);
    if (p) this.decorate(p);
    return p;
  }

  /** Fills the timeline as far as the right edge of the screen. */
  private direct(step: number) {
    this.powerIn -= step;
    const { W } = this.layout, horizon = this.t + (W + 30 - this.column) / GROUND_SPEED;
    // It never needs more than one beat per frame, except when setting a scene.
    for (let i = 0; i < 16 && this.freeFrom < horizon; i++) this.beat();
  }

  /** Is any of these still on its way to the dino? */
  private coming(kinds: readonly EnemyKind[]) {
    for (const e of this.enemies) if (e.active && e.phase !== "leave" && e.x > this.column && kinds.includes(e.kind)) return true;
    return false;
  }

  /**
   * Dinosaurs and flyers take turns, so there is always one thing to watch.
   * Flyers wait until the road is clear, and every one of them attacks; hurdles
   * keep things moving in the meantime.
   */
  private takeTurns(kind: Beat): Beat {
    const flies = kind === "air" || kind === "flock", walks = kind === "ground" || kind === "pack" || kind === "mixed";
    if (flies) this.due ??= kind;
    if (this.due && (flies || walks)) {
      if (this.coming(GROUND)) return this.random() < 0.5 ? "combo" : "hurdle";
      const next = this.due as "air" | "flock";
      this.due = null;
      return next;
    }
    if (!walks || !this.coming(AIR)) return kind;
    this.script.unshift(kind); // straight after the flyers
    return this.random() < 0.5 ? "combo" : "hurdle";
  }

  private beat() {
    const level = this.level, booked = this.crossings.length;
    if (this.powerIn <= 0 && this.script.length === 0) this.script.push("rest");
    const dealt = this.script.shift() ?? this.deal("beat", Object.keys(BEATS) as Beat[], (beat) => {
      const { weight, stage } = BEATS[beat];
      return { weight: mix(weight[0], weight[1], level), stage };
    }) ?? "hurdle";
    const kind = this.takeTurns(dealt);
    if (kind === "rest") { this.breather(); return; }

    /** Where the next jump of this beat may start: as tight as is still fair, plus a little. */
    const next = (extra: number) => {
      let end = this.freeFrom;
      for (let i = booked; i < this.crossings.length; i++) end = Math.max(end, this.crossings[i].at + this.crossings[i].after);
      const pace = this.quickest(end + 2);
      return end + RECOVERY * pace + (extra * pace) / BOOST + 0.02;
    };
    const tight = mix(0.22, 0.06, level);
    const visitor = (deck: string, kinds: readonly EnemyKind[], from: number) => {
      const name = this.dealEnemy(deck, kinds);
      // The lighter dinosaurs often come in twos, side by side.
      const pairs = LIGHT.filter((other) => other !== name && this.stage >= ENEMIES[other].stage[0]);
      const twin = name && LIGHT.includes(name) && pairs.length && this.random() < mix(0.5, 0.8, level) ? pairs[Math.floor(this.random() * pairs.length)] : null;
      return name && ((twin && this.addEnemy(name, from, twin)) || this.addEnemy(name, from));
    };

    switch (kind) {
      case "hurdle": case "platform": {
        const name = kind === "hurdle" ? this.dealProp("hurdle", HURDLES) : this.dealProp("platform", PLATFORMS);
        if (name) this.propAfter(name, this.freeFrom);
        break;
      }
      case "combo": {
        const name = this.dealPattern("combo", COMBOS), p = name && this.addCombo(name, this.freeFrom);
        if (p) this.decorate(p);
        break;
      }
      case "sequence": {
        const names = this.dealPattern("sequence", SEQUENCES) ?? [];
        names.forEach((name, i) => this.propAfter(name, i ? next(tight) : this.freeFrom));
        break;
      }
      case "ground": {
        visitor("ground", GROUND, this.freeFrom);
        // Often a hurdle straight after, so the road between dinosaurs is never bare.
        if (this.random() < mix(0.45, 0.6, level)) { const name = this.dealProp("hurdle", HURDLES); if (name) this.propAfter(name, next(tight)); }
        break;
      }
      case "pack": {
        // Two different dinosaurs, later sometimes three, on each other's heels.
        const size = this.random() < level * 0.7 ? 3 : 2;
        for (let i = 0; i < size; i++) visitor("ground", GROUND, i ? next(tight) : this.freeFrom);
        break;
      }
      case "air": case "flock": {
        const size = kind === "flock" ? 2 : 1;
        for (let i = 0; i < size; i++) {
          visitor("air", AIR, i ? next(tight) : this.freeFrom);
        }
        break;
      }
      case "mixed": {
        // A dinosaur or a flyer, never both, between hurdles.
        const parts = [this.coming(GROUND) || this.random() < 0.7 ? "ground" : "air", "hurdle"].sort(() => this.random() - 0.5);
        if (level > 0.6 && this.random() < 0.5) parts.push("hurdle");
        parts.forEach((part, i) => {
          const from = i ? next(tight) : this.freeFrom;
          if (part === "ground") visitor("ground", GROUND, from);
          else if (part === "air") visitor("air", AIR, from);
          else { const name = this.dealProp("hurdle", HURDLES); if (name) this.propAfter(name, from); }
        });
        break;
      }
      case "hazard": {
        const name = this.deal("hazard", HAZARDS, (hazard) => (hazard === "mine" || hazard === "laser" ? PROPS[hazard] : ENEMIES[hazard]));
        if (name === "mine" || name === "laser") this.propAfter(name, this.freeFrom);
        else if (name) this.addEnemy(name, this.freeFrom);
      }
    }
    // Room to breathe between beats shrinks as the run goes on.
    this.freeFrom = this.crossings.length > booked
      ? next(this.between(mix(0.22, 0.02, Math.min(1, level * 1.5)), mix(0.5, 0.1, Math.min(1, level * 1.5))))
      : this.freeFrom + 0.2;
  }

  /** A pattern may be used once all of its parts have been unlocked. */
  private dealPattern(deck: string, patterns: readonly PropKind[][]) {
    const name = this.deal(deck, patterns.map((_, i) => String(i)), (i) => {
      const froms = patterns[+i].map((kind) => PROPS[kind].stage[0]), from = Math.max(...froms);
      return { weight: 1, stage: [from, from + 0.4] };
    });
    return name === null ? null : patterns[+name];
  }

  /** Coins to run through, and now and then something better. No jumping needed. */
  private breather() {
    const { px } = this.layout, pace = this.quickest(this.freeFrom) / BOOST;
    const from = Math.max(this.freeFrom, this.entryTime("coin")), gap = 0.12 * pace;
    let count = 3 + Math.floor(this.random() * 3);
    // A wave of coins, low to high and back: worth a hop or two.
    const lift = this.between(0, Math.PI * 2);
    for (let i = 0; i < count; i++) this.addItem("coin", from + i * gap, px * (13 + 9 * Math.sin(lift + i * 0.9)));
    if (this.powerIn <= 0) {
      // Someone who is struggling is likelier to be handed a heart.
      const roll = this.random(), need = (MAX_HEARTS - this.hearts) * 0.3 || 0.08;
      this.addItem(roll < need ? "heart" : roll < need + (1 - need) * 0.5 ? "shield" : "speed", from + ++count * gap, px * 14);
      this.powerIn = this.between(14, 22);
    }
    this.freeFrom = from + count * gap + 0.1;
  }

  /** Coins that follow the line of the jump, or wait on top of a platform. */
  private decorate(p: Prop) {
    const { px, dinoH } = this.layout, { type } = PROPS[p.kind];
    if (type === "spring" || type === "portal" || this.random() > 0.6) return;
    const c = this.crossings[this.crossings.length - 1];
    if (c.mode === "land") {
      const gem = this.random() < 0.3;
      for (let i = -1; i <= 1; i++) this.addItem(gem && !i ? "gem" : "coin", p.at + i * 0.13, c.height + px * 10);
      return;
    }
    const pace = this.quickest(c.at) / BOOST, force = this.jumpForce(c, 0.03, pace), apex = (force * force) / (2 * GRAVITY);
    for (let i = -1; i <= 1; i++) {
      this.addItem("coin", c.at + i * 0.2 * pace, apex - 0.5 * GRAVITY * (i * 0.2) ** 2 + dinoH * 0.5);
    }
  }

  /** Clears the way for a few seconds of nothing but coins. */
  private enterPortal() {
    const { ground, dinoH, px } = this.layout;
    this.warp = 0.5;
    this.earn(100, this.column, ground - dinoH - 10);
    for (const e of this.enemies) if (e.active) this.dissolve(e);
    for (const p of this.props) if (p.active && p.x > this.column + 60) this.puff(p.x, ground - p.h / 2, PLASMA[2], 4, true);
    this.clear();
    this.bonus = 4.6;
    for (let i = 0; i < 16; i++) {
      this.addItem(i % 5 === 4 ? "gem" : "coin", this.t + 0.9 + i * 0.2, px * (18 + 9 * Math.sin(i * 0.7)));
    }
    this.script = [];
    this.freeFrom = this.t + 4.4;
    this.fillScreen(); // under cover of the flash
  }

  // ── How each visitor moves ────────────────────────────────────────────────
  private fireBolt(e: Enemy, y: number, targetY: number, speed: number) {
    // The shot is on its way now, whatever happens to whoever fired it.
    let mine: Crossing | null = null;
    for (const c of this.crossings) if (c.owner === e && (!mine || c.at < mine.at)) mine = c;
    if (mine) mine.owner = null;
    const b = this.free(this.bolts), x = e.kind === "turret" ? e.x - e.w / 2 : e.x;
    if (!b) return;
    const distance = Math.hypot(this.column - x, targetY - y) || 1;
    b.active = true; b.x = x; b.y = y; b.age = 0;
    b.vx = ((this.column - x) / distance) * speed; b.vy = ((targetY - y) / distance) * speed;
    this.puff(x, y, EMBER[1], 5);
  }

  private stepEnemy(e: Enemy, step: number, dt: number) {
    if (e.flash > 0) {
      e.flash -= dt;
      if (e.flash <= 0) { this.dissolve(e); e.active = false; }
      return;
    }
    const { ground, px } = this.layout, spec = ENEMIES[e.kind], column = this.column, { own } = e;
    e.age += step; e.clock += step; e.jolt -= dt;
    const enter = (phase: Enemy["phase"]) => { e.phase = phase; e.clock = 0; e.fromX = e.x; e.fromY = e.y; };
    const arriving = e.phase === "approach", inRange = e.x < e.engageX;

    switch (spec.move) {
      case "walk":
        e.x -= (GROUND_SPEED + own) * step;
        if (arriving && inRange) enter("attack");
        e.y = e.baseY - this.hop(e) - (e.kind === "raptor" ? Math.abs(Math.sin(e.age * 8)) * px * 2.4 : 0);
        e.curled = e.kind === "shell" && e.seen % 1.7 > 0.35 && e.seen % 1.7 < 1.2; // once it is being aimed at
        this.leaveTrail(e, dt);
        break;
      case "charge":
        if (arriving) {
          e.x -= (GROUND_SPEED + 40) * step;
          e.y = e.baseY - this.hop(e);
          if (inRange) enter("windup");
        } else if (e.phase === "windup") {
          // Plants its feet and lights up: the tell before the charge.
          e.x -= GROUND_SPEED * step;
          e.charge = clamp(e.clock / 0.8);
          if (e.clock >= 0.8) enter("attack");
        } else {
          e.x -= (GROUND_SPEED + own) * step;
          e.y = e.baseY - this.hop(e);
        }
        break;
      case "bounce":
        e.x -= (GROUND_SPEED + own) * step;
        e.y = e.baseY - Math.abs(Math.sin(4.2 * (this.t - e.at))) * px * 17;
        e.turn -= 7 * step;
        if (arriving && inRange) enter("attack");
        break;
      case "roll":
        e.x -= (GROUND_SPEED + own) * step;
        e.y = e.baseY - this.hop(e);
        e.turn -= ((GROUND_SPEED + own) / (e.h / 2)) * step;
        break;
      case "turret": {
        e.x -= GROUND_SPEED * step;
        if (arriving && inRange) enter("attack");
        const wait = e.shotsAt.length ? e.shotsAt[0] - this.t : 9;
        e.charge = clamp(1 - wait / 0.9);
        if (wait <= 0) {
          e.shotsAt.length = 0;
          this.fireBolt(e, ground - e.h * 0.72, ground - e.h * 0.72, GROUND_SPEED + own);
        }
        break;
      }
      case "hover": {
        if (arriving) {
          e.x -= 230 * step;
          e.y = e.baseY + Math.sin(e.age * 3) * 8;
          if (inRange) { enter("attack"); e.x = e.engageX; }
        } else if (e.phase === "attack") {
          const wait = e.shotsAt[0] - this.t;
          e.y = e.baseY + Math.sin(e.age * 3) * 5;
          e.charge = clamp(1 - wait / 0.9);
          if (wait <= 0) {
            e.shotsAt.shift();
            this.fireBolt(e, e.y + e.h * 0.4, ground - px * 7, own);
            if (!e.shotsAt.length) enter("leave");
          }
        } else {
          e.charge = 0;
          e.x += 90 * step;
          e.y -= Math.min(e.clock * 300, 320) * step;
        }
        break;
      }
      case "zigzag": {
        const sway = (Math.sin(e.age * 6.5 + e.seed) + 0.6 * Math.sin(e.age * 10.7 + e.seed * 2)) * px * 9;
        e.x -= (arriving ? APPROACH : own) * step;
        if (arriving) {
          e.y = e.baseY + sway;
          if (inRange) enter("attack");
        } else if (e.x > column - 60) {
          // Settles as it gets close, so the last moment can be read.
          e.y = mix(e.baseY, e.strikeY, smooth((e.fromX - e.x) / (e.fromX - column - 60))) + sway * clamp((e.x - column - 60) / 260);
        } else {
          e.y -= 190 * step;
        }
        break;
      }
      case "swoop":
        if (arriving) {
          e.x -= APPROACH * step;
          e.y = e.baseY + Math.sin(e.age * 2.4) * 12;
          if (inRange) enter("windup");
        } else if (e.phase === "windup") {
          // Brakes and rises a little: the tell before the swoop.
          const p = clamp(e.clock / WINDUP), eased = 1 - (1 - p) ** 2;
          e.x = e.fromX - eased * 34;
          e.y = e.fromY - eased * 22;
          if (p === 1) enter("attack");
        } else {
          e.x -= own * step;
          // Drops to the dino's knees, skims the ground, then climbs away.
          if (e.x > column - 60) e.y = mix(e.fromY, e.strikeY, smooth((e.fromX - e.x) / (e.fromX - column - 70)));
          else e.y -= 220 * step;
        }
    }
    if (e.x < -e.w || (e.phase === "leave" && e.x > this.layout.W + e.w * 2) || e.y < -400) { e.active = false; this.release(e); }
  }

  /** Visitors leap whatever they overtake. Never near the dino, where their height matters. */
  private hop(e: Enemy) {
    const near = Math.abs(e.x - this.column) - 80;
    if (near <= 0 || e.x > this.layout.W + e.w) return 0;
    let height = 0;
    for (const p of this.props) {
      if (!p.active || p.lift || p.kind === "portal") continue;
      const reach = (p.w + e.w) / 2 + this.layout.px * 12, away = Math.abs(p.x - e.x);
      if (away < reach) height = Math.max(height, ((PROPS[p.kind].type === "gap" ? 0 : p.h) + this.layout.px * 4) * smooth((1 - away / reach) * 2.4));
    }
    return height * clamp(near / 60);
  }

  /** Dust behind runners, embers off magma, frost behind ice. */
  private leaveTrail(e: Enemy, dt: number) {
    if (e.kind !== "runner" && e.kind !== "magma" && e.kind !== "ice") return;
    this.trail -= dt;
    if (this.trail > 0) return;
    this.trail = 0.09;
    const hot = e.kind === "magma", { px, ground } = this.layout;
    const color = hot ? EMBER[Math.floor(this.random() * 3)] : e.kind === "ice" ? "#7fdcf5" : DUST;
    this.bit(e.x + e.w * 0.3, ground - (hot ? e.h * this.between(0.4, 0.9) : 3), 40, -this.between(15, 50), 0.45, px * this.between(1, 1.7), color, e.kind === "ice");
  }

  // ── Contact ───────────────────────────────────────────────────────────────
  private hurt(amount: number, by: string) {
    if (this.over > 0 || this.safe > 0 || this.shield > 0) return;
    this.hearts = Math.max(0, this.hearts - amount);
    this.safe = 1.7;
    this.stun = 1.4;
    this.flinch = FLINCH;
    this.streak = 0;
    this.heat = Math.max(0, this.heat - 8);
    this.stats.hurt++;
    this.stats.hurtBy[by] = (this.stats.hurtBy[by] ?? 0) + 1;
    this.puff(this.column, this.layout.ground + this.dino.y - this.layout.dinoH * 0.5, EMBER[2], 8);
    if (!this.hearts) this.endRun();
  }

  private touch() {
    if (this.entrance < 1) return;
    const { ground, dinoH, px, petW } = this.layout, cx = this.column;
    const left = cx - this.reach, right = cx + this.reach;
    const bottom = ground + this.dino.y - 3, top = bottom - dinoH * 0.8;
    const hits = (x: number, y: number, w: number, h: number, b: Box) =>
      x + w * (b[0] - 0.5) < right && x + w * (b[2] - 0.5) > left && y + h * (b[1] - 0.5) < bottom && y + h * (b[3] - 0.5) > top;

    for (const p of this.props) {
      if (!p.active || Math.abs(p.x - cx) > p.w / 2 + 160) continue;
      const spec = PROPS[p.kind];
      const under = Math.abs(p.x - cx) < p.w / 2 + 3;
      if (spec.top && under && !this.dino.air && Math.abs(-this.dino.y - p.lift - p.h * (1 - spec.boxes[0][1])) < 2) {
        if (!p.ridden && spec.type === "step") this.boost = Math.max(this.boost, p.kind === "boostPad" ? 1.6 : 2.6);
        p.ridden = true;
      }
      if (spec.type === "spring") {
        if (!p.used && Math.abs(p.x - cx) < p.w * 0.4 && -this.dino.y < p.h) {
          p.used = true; p.since = 0;
          // Thrown so as to come down on the plank, whatever the speed just now.
          const plank = this.props.find((q) => q.active && q.kind === "hanging" && q.at > this.t && q.at < this.t + 3);
          const time = plank ? (plank.at - this.t) / Math.max(this.pace, 0.4) : 0;
          const rise = plank ? plank.lift + plank.h * (1 - PROPS.hanging.boxes[0][1]) - p.h * 0.9 : 0;
          this.dino.y = -p.h * 0.9; this.dino.air = this.doubled = true;
          this.dino.vy = plank ? -clamp(rise / time + 0.5 * GRAVITY * time, 700, 1000) : -SPRING_JUMP;
          this.puff(p.x, ground - p.h, EMBER[0], 6);
        }
      } else if (spec.type === "portal") {
        if (!p.used && Math.abs(p.x - cx) < 10) { this.enterPortal(); return; }
      } else if (spec.type === "hurdle") {
        const lit = p.kind === "laser" && this.beamPower(p) === 1 && p.x - p.w / 2 - this.beam < right && p.x > left
          && bottom > ground - p.h * 0.62 && top < ground - p.h * 0.4;
        if (!p.touched && !p.ridden && (lit || spec.boxes.some((box) => hits(p.x, ground - p.h / 2, p.w, p.h, box)))) {
          p.touched = true;
          this.hurt(1, p.kind);
          if (p.kind === "mine") { this.explode(p.x, ground - p.h / 2); p.active = false; }
        } else if (p.kind === "mine" && p.x < cx - petW - px * 26) {
          // Jumped over: it goes off harmlessly, well behind.
          this.explode(p.x, ground - p.h / 2);
          p.active = false;
        }
      }
    }

    for (const e of this.enemies) {
      if (!e.active || e.flash > 0 || e.touched || !hits(e.x, e.y, e.w, e.h, ENEMIES[e.kind].box)) continue;
      const { health, damage = 1 } = ENEMIES[e.kind], shielded = this.shield > 0;
      e.touched = true;
      if (e.kind === "magma") this.explode(e.x, e.y);
      if (!shielded) this.hurt(damage, e.kind);
      // Light ones burst on contact; a shield deals with the rest.
      if (e.active && (shielded || health === 1)) this.defeat(e, shielded);
    }

    for (const b of this.bolts) {
      const r = px * 2;
      if (!b.active || b.x - r > right || b.x + r < left || b.y - r > bottom || b.y + r < top) continue;
      b.active = false;
      this.puff(b.x, b.y, EMBER[1], 7);
      this.hurt(1, "bolt");
    }

    for (const item of this.items) {
      if (!item.active || Math.abs(item.x - cx) > this.reach + px * 8 || item.y > bottom + px * 5 || item.y < top - px * 7) continue;
      item.active = false;
      this.collect(item);
    }
  }

  private collect({ kind, x, y }: Item) {
    const { points, seconds = 0 } = ITEMS[kind];
    this.stats.taken[kind] = (this.stats.taken[kind] ?? 0) + 1;
    if (kind === "shield") this.shield = seconds;
    if (kind === "speed") this.boost = Math.max(this.boost, seconds);
    const spare = kind === "heart" && this.hearts === MAX_HEARTS;
    if (kind === "heart" && !spare) this.hearts++;
    this.earn(spare ? points * 2 : points, x, y - this.layout.px * 6, kind);
    this.puff(x, y, kind === "shield" ? "#38c8d8" : kind === "heart" ? "#e5383b" : "#ffb400", kind === "coin" ? 5 : 9, true);
  }

  private defeat(e: Enemy, scored: boolean) {
    this.release(e);
    e.flash = 0.07;
    if (!scored) return;
    this.stats.kills++;
    this.earn(ENEMIES[e.kind].points, e.x, e.y - e.h / 2);
  }

  // ── The gun ───────────────────────────────────────────────────────────────
  /** End of the barrel, measured along the weapon from the hand that grips it. */
  get muzzle() {
    const { grip, muzzle } = this.options.weapon, { gunW, gunH } = this.layout;
    return { x: (muzzle[0] - grip[0]) * gunW, y: (muzzle[1] - grip[1]) * gunH };
  }

  /** The visitor in range that will arrive first and still needs shooting. */
  private threat(dt: number) {
    let best: Enemy | null = null;
    for (const e of this.enemies) {
      const { health } = ENEMIES[e.kind];
      if (!e.active || e.flash > 0 || !health || e.phase === "leave" || e.x < this.column + 30 || e.x > this.layout.W - 20) continue;
      // The tougher they are, the sooner it is worth starting on them.
      if (e.phase === "approach" && (health === 1 || e.x > e.engageX + 90 * health)) continue;
      e.seen += dt;
      if (e.committed < health * this.options.weapon.rounds && (!best || e.at < best.at)) best = e;
    }
    return best;
  }

  private stepGun(dt: number) {
    const { weapon } = this.options, { px } = this.layout;
    const aimed = this.burst?.target;
    if (aimed && (!aimed.active || aimed.serial !== this.burst?.serial || aimed.flash > 0 || aimed.x < this.column + 24)) {
      this.burst = null;
      this.cooldown = 0.15;
    }
    const threat = this.over > 0 ? null : this.threat(dt);
    const gun = this.hold, m = this.muzzle, mark = this.burst?.target ?? threat;
    // Line up the barrel, which sits above the hand, rather than the hand itself.
    const wanted = mark
      ? clamp(Math.atan2(mark.y - gun.y, mark.x - gun.x) - Math.atan2(m.y, Math.max(m.x, mark.x - gun.x)), HIGHEST_AIM, LOWEST_AIM)
      : REST_AIM;
    if (mark || !this.firing) this.aim += (wanted - this.aim) * (1 - Math.exp(-dt * (mark ? 14 : 5)));

    this.recoil *= Math.exp(-dt * 14);
    this.spark -= dt;
    this.cooldown -= dt;
    if (!this.burst && threat && threat.seen >= threat.fireAt && this.cooldown <= 0 && !this.options.unarmed) {
      this.burst = { target: threat, serial: threat.serial, left: weapon.rounds, wait: 0 };
    }
    const burst = this.burst;
    if (burst) {
      burst.wait -= dt;
      while (burst.left > 0 && burst.wait <= 0) {
        burst.left--;
        burst.wait += weapon.interval;
        burst.target.committed++;
        this.recoil = weapon.recoil;
        this.spark = 0.06;
        this.sparkSize = this.between(0.8, 1.15);
        const s = this.free(this.shots);
        if (s) {
          s.active = true; s.age = 0; s.angle = gun.angle; s.target = burst.target; s.serial = burst.serial;
          s.x = gun.x + Math.cos(gun.angle) * m.x - Math.sin(gun.angle) * m.y;
          s.y = gun.y + Math.sin(gun.angle) * m.x + Math.cos(gun.angle) * m.y;
          s.offX = this.between(-1, 1) * weapon.spread * px;
          s.offY = this.between(-1, 1) * weapon.spread * px;
        }
        this.options.onShot?.();
      }
      if (burst.left === 0) {
        this.cooldown = burst.target.committed < ENEMIES[burst.target.kind].health * weapon.rounds ? weapon.follow : 0.35;
        this.burst = null;
      }
    }

    // A sparkle shed along the way now and then.
    this.sparkle -= dt;
    if (this.sparkle <= 0) {
      this.sparkle = this.calm ? 0.12 : 0.03;
      const s = this.shots[Math.floor(this.random() * 8)];
      if (s.active) this.bit(s.x, s.y, this.between(-60, 60), this.between(-50, 30), 0.3, px * this.between(0.6, 1.1), PLASMA[this.random() < 0.4 ? 1 : 2], true);
    }

    // Rounds steer onto their target, so exactly enough of them are fired.
    const reach = weapon.speed * dt;
    this.firing = false;
    for (const s of this.shots) {
      if (!s.active) continue;
      s.age += dt;
      this.firing = true;
      const e = s.target;
      if (e.active && e.serial === s.serial && e.flash <= 0) {
        const dx = e.x + s.offX - s.x, dy = e.y + s.offY - s.y;
        if (Math.hypot(dx, dy) <= reach + px * 4) {
          s.active = false;
          this.glow(e.x + s.offX, e.y + s.offY, weapon.bolt[1] / (e.curled ? 5 : 2.6));
          this.bit(e.x + s.offX, e.y + s.offY, this.between(-90, 40), this.between(-90, 20), 0.35, px * 1.1, PLASMA[2], true);
          // A tucked-in shell turns most of a round aside; make up for it.
          if (e.curled) e.committed -= 0.7;
          e.hits += e.curled ? 0.3 : 1;
          e.jolt = 0.05;
          if (e.hits >= ENEMIES[e.kind].health * weapon.rounds - 0.01) this.defeat(e, true);
          continue;
        }
        s.angle = Math.atan2(dy, dx);
      }
      s.x += Math.cos(s.angle) * reach;
      s.y += Math.sin(s.angle) * reach;
      if (s.x > this.layout.W + 60 || s.y < -200 || s.y > this.layout.ground || s.age > 1.5) s.active = false;
    }
  }

  // ── One frame ─────────────────────────────────────────────────────────────
  /** Long frames are split up, so jumps and contact do not depend on frame rate. */
  update(dt: number) {
    const steps = Math.max(1, Math.ceil(dt / 0.0175));
    for (let i = 0; i < steps; i++) this.step(dt / steps);
  }

  private step(dt: number) {
    const target = this.over > 0 ? 0 : this.basePace * (this.stun > 0 ? EASE_OFF : this.boost > 0 ? BOOST : 1);
    this.pace += (target - this.pace) * (1 - Math.exp(-dt * (this.over > 0 ? 6 : 3)));
    const step = dt * this.pace, { layout } = this;
    this.t += step;
    this.entrance = Math.min(1, this.entrance + dt / 1.3);
    const beat = Math.floor(this.petClock * 24);
    this.petClock += dt * Math.min(1, this.pace);
    this.idle += dt;
    if (this.mine && this.auto) { this.bank(); this.mine = false; }
    this.stun -= dt; this.ledge -= dt;
    this.landed -= dt; this.flinch -= dt;
    this.airborne = this.dino.air ? this.airborne + dt : 0;
    this.crouch = false;
    this.safe -= dt; this.warp -= dt; this.buffered -= dt;
    this.shield = Math.max(0, this.shield - dt);
    this.boost = Math.max(0, this.boost - dt);

    if (this.over > 0) {
      this.over -= dt;
      if (this.over <= 0) this.newRun();
    } else if (this.entrance === 1) {
      // Difficulty follows time played, nudged by score and by how it is going.
      this.streak += dt;
      const form = 0.05 * this.hearts + 0.08 * clamp(this.streak / 30) + 0.07 * clamp(this.score / 6000);
      this.heat += dt * (0.82 + form);
      const goal = this.heat < 30 ? this.heat / 30 : this.heat < 90 ? 1 + (this.heat - 30) / 60 : 2 + clamp((this.heat - 90) / 90);
      this.stage += (goal - this.stage) * (1 - Math.exp(-dt * 0.8));
      this.score += dt * 5 * this.pace * (this.boost > 0 ? 2 : 1);
      if (this.bonus > 0) this.bonus -= step;
      this.direct(step);
    }

    for (const p of this.props) {
      if (!p.active) continue;
      p.x = this.propX(p);
      if (p.since >= 0) p.since += dt;
      if (p.x < -p.w) p.active = false;
    }
    for (const item of this.items) {
      if (!item.active) continue;
      item.x = this.column + (item.at - this.t) * GROUND_SPEED;
      if (item.x < -30) item.active = false;
    }
    for (const e of this.enemies) if (e.active) this.stepEnemy(e, step, dt);
    for (const b of this.bolts) {
      if (!b.active) continue;
      b.age += dt; b.x += b.vx * step; b.y += b.vy * step;
      if (b.x < -20 || b.y > layout.ground) b.active = false;
    }
    for (let i = this.crossings.length - 1; i >= 0; i--) {
      // Kept until the pet, which runs behind, has passed as well.
      const c = this.crossings[i];
      if (this.t > c.at + c.after + 1) this.crossings.splice(i, 1);
    }

    const dinoCentre = this.dinoX + layout.dinoW * 0.5, petCentre = this.petX + layout.petW * 0.5;
    if (this.over <= 0 && this.entrance === 1) {
      this.steer(this.dino, 0);
      this.steer(this.pet, dinoCentre - petCentre);
      if (this.buffered > 0 && !this.dino.air) { this.buffered = 0; this.jump(); }
    }
    this.move(this.dino, dinoCentre, layout.dinoW * 0.5, dt);
    this.move(this.pet, petCentre, layout.petW * 0.6, dt);
    this.stepLegs(dt);
    this.stepPet(dt);
    this.touch();
    this.pose();
    this.grip();
    this.stepGun(dt);
    this.grip(); // again, now that a shot may have pushed it back

    // Streaks behind the dino while it is sped up.
    if (this.boost > 0 && Math.floor(this.petClock * 24) !== beat) {
      this.bit(this.dinoX + layout.dinoW * 0.2, layout.ground + this.dino.y - this.between(0.1, 0.8) * layout.dinoH, -190, 0, 0.28, layout.px * 1.3, PLASMA[1 + (beat % 2)]);
    }

    for (const g of this.glows) if (g.active && (g.age += dt) >= 0.16) g.active = false;
    for (const p of this.pops) if (p.active && (p.age += dt) >= 0.8) p.active = false;
    for (const b of this.bits) {
      if (!b.active) continue;
      b.age += dt;
      if (b.age >= b.life) { b.active = false; continue; }
      b.x += b.vx * dt;
      b.y = Math.min(b.y + b.vy * dt, layout.ground - 2);
      b.vx *= Math.exp(-dt * 1.5);
      b.vy += (b.puff ? 55 : b.spark ? 40 : 260) * dt;
    }
  }
}
