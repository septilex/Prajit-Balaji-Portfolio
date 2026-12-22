import { CLOUD, PLASMA_PAD, bake, bakeGlow, bakePlasma, bakeStar, bakeText, canvasOf, type Bitmap, type WeaponSpec } from "../dinoSprites";
import { ATLAS, type SpriteName } from "./atlas";
import { ENEMIES, PROPS } from "./catalog";
import { BODIES, FRAME } from "./frames";
import { PETS, PET_FRAME } from "./pets";
import { ARMS, bakeHero, type Hero } from "./hero";
import { TALL, looseFor } from "./rig";
import { GOLD, GOLD_INK, GOLD_LO, INK_SOFT as INK, goldAlpha, inkAlpha } from "../../lib/theme";
import { MAX_HEARTS, type DinoWorld, type Enemy, type Layout, type Prop } from "./world";

/* Draws the world. Artwork is scaled to the screen once, when the size changes;
   after that a frame is little more than one drawImage per visible object. */

const DUST = "#918778";
const STRIDE = [0, 1, 0, 2];
const FLAP = [0, 1, 2, 1];

interface Frame { x: number; y: number; w: number; h: number }
export interface Pictures { hero: HTMLImageElement; pet: HTMLImageElement; gun: HTMLImageElement; world: HTMLImageElement }
interface Art {
  hero: Hero; pet: Bitmap;
  sheet: Bitmap; flash: Bitmap;
  frames: Record<SpriteName, Frame[]>;
  clouds: Bitmap[]; ground: Bitmap; bolt: Bitmap; glow: Bitmap; ember: Bitmap; star: Bitmap; bubble: Bitmap;
  digits: Bitmap[]; points: Bitmap[]; labels: Record<"over" | "best" | "record" | "up" | "shield" | "speed" | "heart", Bitmap>;
}

/** Colours of each creature, for when it falls apart. */
export function samplePalette(image: HTMLImageElement) {
  const canvas = canvasOf(image.width, image.height);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const palette: Partial<Record<SpriteName, string[]>> = {};
  if (!ctx) return palette;
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, image.width, image.height);
  for (const name of Object.keys(ENEMIES) as SpriteName[]) {
    const { w, h, at: [[left, top]] } = ATLAS[name], colors: string[] = [];
    for (let i = 0; i < 160 && colors.length < 24; i++) {
      const o = ((top + Math.floor(Math.random() * h)) * image.width + left + Math.floor(Math.random() * w)) * 4;
      // Mostly the creature's colours; its near-black outline only now and then.
      if (data[o + 3] && (i % 6 === 0 || data[o] + data[o + 1] + data[o + 2] > 150)) colors.push(`rgb(${data[o]},${data[o + 1]},${data[o + 2]})`);
    }
    if (colors.length) palette[name] = colors;
  }
  return palette;
}

export class DinoPainter {
  pictures: Pictures | null = null;
  private ctx: CanvasRenderingContext2D;
  private weapon: WeaponSpec;
  private art: Art | null = null;
  private layout!: Layout;
  private scale = 1;
  private sky = 0;
  private big = false;
  private clouds: { x: number; y: number; type: number }[] = [];
  private get skin() { return this.layout.skin ?? 0; }
  /** Hearts and score, drawn once per change, and what they last showed. */
  private panel = canvasOf(1, 1);
  private panelX = 0;
  private panelY = 0;
  private shown: number[] = [];
  private next: number[] = [];

  constructor(ctx: CanvasRenderingContext2D, weapon: WeaponSpec) {
    this.ctx = ctx;
    this.weapon = weapon;
  }

  // ── Preparing the artwork ─────────────────────────────────────────────────
  resize(layout: Layout, scale: number, sky: number, compact: boolean) {
    const { W, px } = layout;
    this.layout = layout; this.scale = scale; this.sky = sky; this.big = compact;
    const count = W > 1200 ? 6 : 4;
    this.clouds = Array.from({ length: count }, (_, i) => ({
      x: ((i + 0.1 + Math.random() * 0.6) / count) * W, y: this.cloudHeight(), type: i % 3,
    }));
    const image = this.pictures?.world;
    if (!image) return;

    const cell = px * scale, text = cell * (compact ? 1.35 : 0.8);
    const { ground, rest, petW, petH, dinoH, hud } = layout;
    // The pet's frames, scaled once to the screen: one cell is drawn per frame.
    const strip = this.pictures!.pet, petK = (petH / PET_FRAME.tall) * scale;
    const pet = canvasOf(Math.round(strip.width * petK), Math.round(strip.height * petK)), p = pet.getContext("2d");
    if (p) { p.imageSmoothingQuality = "high"; p.drawImage(strip, 0, 0, pet.width, pet.height); }
    this.panelX = hud ? hud.x : Math.max(px * 6, rest - petW - px * 10);
    this.panelY = hud ? hud.y - px : ground + px * (compact ? 5 : 8);
    this.shown.length = 0;
    this.art = {
      hero: bakeHero(this.pictures!.hero, this.pictures!.gun, this.skin, this.weapon, (dinoH / TALL) * scale, (layout.gunW * TALL) / dinoH), pet,
      ...this.scaleSheet(image, cell / 2),
      clouds: [2, 2.8, 3.6].map((size) => bake(CLOUD, cell * size, DUST)),
      ground: this.bakeGround(cell),
      bolt: bakePlasma(this.weapon.bolt[0] * cell, this.weapon.bolt[1] * cell),
      glow: bakeGlow(cell * 8, "plasma"), ember: bakeGlow(cell * 8, "ember"),
      star: bakeStar(cell * 12), bubble: this.bakeBubble(layout.dinoH * 0.66 * scale),
      digits: [..."0123456789"].map((c) => bakeText(c, text, INK)),
      points: [..."0123456789+"].map((c) => bakeText(c, text, GOLD_INK)),
      labels: {
        over: bakeText("RUN OVER", text * 1.6, GOLD_INK),
        best: bakeText("BEST", text, INK), record: bakeText("NEW BEST", text, GOLD_INK), up: bakeText("^", text * 1.2, GOLD_INK),
        shield: bakeText("SHIELD", text, "#127f93"), speed: bakeText("SPEED X2", text, GOLD_LO), heart: bakeText("HEART", text, "#c92a2a"),
      },
    };
    this.panel = canvasOf(px * 140 * (compact ? 1.65 : 1) * scale, px * 34 * scale);
  }

  /** On desktop the scene is in front of the page, so clouds keep above its text. */
  private cloudHeight() {
    const { H, inline } = this.layout;
    return inline ? H * (0.03 + Math.random() * 0.21) : 24 + Math.random() * 100;
  }

  private scaleSheet(image: HTMLImageElement, k: number): Pick<Art, "sheet" | "flash" | "frames"> {
    // Enlarge without smoothing first, then reduce smoothly to the exact size:
    // every art pixel stays crisp and the same width at any screen density.
    let source: CanvasImageSource = image, zoom = 1;
    if (k > 1) {
      zoom = Math.ceil(k) + 1;
      const enlarged = canvasOf(image.width * zoom, image.height * zoom), big = enlarged.getContext("2d");
      if (big) { big.imageSmoothingEnabled = false; big.drawImage(image, 0, 0, enlarged.width, enlarged.height); }
      source = enlarged;
    }
    const sheet = canvasOf(image.width * k + 2, image.height * k + 2), ctx = sheet.getContext("2d");
    const frames = {} as Art["frames"];
    if (ctx) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; }
    for (const name of Object.keys(ATLAS) as SpriteName[]) {
      const { w, h, at } = ATLAS[name];
      frames[name] = at.map(([x, y]) => {
        const frame = { x: Math.round(x * k), y: Math.round(y * k), w: Math.round(w * k), h: Math.round(h * k) };
        ctx?.drawImage(source, x * zoom, y * zoom, w * zoom, h * zoom, frame.x, frame.y, frame.w, frame.h);
        return frame;
      });
    }
    // The same pictures washed with plasma, shown for an instant on the last hit.
    const flash = canvasOf(sheet.width, sheet.height), wash = flash.getContext("2d");
    if (wash) {
      wash.drawImage(sheet, 0, 0);
      wash.globalCompositeOperation = "source-atop";
      wash.fillStyle = "rgba(190, 236, 255, 0.85)";
      wash.fillRect(0, 0, flash.width, flash.height);
    }
    return { sheet, flash, frames };
  }

  private bakeGround(cell: number): Bitmap {
    const { W, px } = this.layout;
    const strip = canvasOf((W + px * 12) * this.scale, cell * 5), g = strip.getContext("2d");
    if (!g) return strip;
    g.fillStyle = INK;
    g.globalAlpha = 0.75;
    g.fillRect(0, 0, strip.width, Math.max(1, Math.round(this.scale)));
    g.globalAlpha = 0.5;
    for (let x = 0; x < strip.width; x += cell * 12) {
      g.fillRect(x, cell * 2, cell * 2, cell * 0.7);
      g.fillRect(x + cell * 5, cell * 3.5, cell, cell * 0.7);
      g.fillRect(x + cell * 9, cell * 1.5, cell * 1.5, cell * 0.5);
    }
    return strip;
  }

  private bakeBubble(radius: number): Bitmap {
    const canvas = canvasOf(radius * 2, radius * 2), g = canvas.getContext("2d");
    if (!g) return canvas;
    const fill = g.createRadialGradient(radius, radius, radius * 0.55, radius, radius, radius);
    fill.addColorStop(0, "rgba(56, 200, 216, 0.04)");
    fill.addColorStop(0.82, "rgba(56, 200, 216, 0.22)");
    fill.addColorStop(0.93, "rgba(18, 140, 170, 0.85)");
    fill.addColorStop(0.95, "rgba(210, 250, 255, 0.95)");
    fill.addColorStop(1, "rgba(56, 200, 216, 0)");
    g.fillStyle = fill;
    g.fillRect(0, 0, canvas.width, canvas.height);
    return canvas;
  }

  // ── Drawing helpers ───────────────────────────────────────────────────────
  private snap(value: number) { return Math.round(value * this.scale) / this.scale; }

  private bitmap(image: Bitmap, x: number, y: number) {
    this.ctx.drawImage(image, this.snap(x), this.snap(y), image.width / this.scale, image.height / this.scale);
  }

  private sprite(name: SpriteName, frame: number, centre: number, middle: number, flash = false, narrow = 1) {
    const art = this.art;
    if (!art) return;
    const f = art.frames[name][frame], w = (f.w / this.scale) * narrow, h = f.h / this.scale;
    this.ctx.drawImage(flash ? art.flash : art.sheet, f.x, f.y, f.w, f.h, this.snap(centre - w / 2), this.snap(middle - h / 2), w, h);
  }

  /** Turned or stretched about its middle; the plain version above is cheaper. */
  private posed(name: SpriteName, frame: number, x: number, y: number, turn: number, sx: number, sy: number, flash = false) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(this.snap(x), this.snap(y));
    if (turn) ctx.rotate(turn);
    if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
    this.sprite(name, frame, 0, 0, flash);
    ctx.restore();
  }

  /** A picture turned about (x, y). Setting the transform outright is cheaper than saving and restoring everything. */
  private turned(image: Bitmap, x: number, y: number, turn: number, left: number, top: number, w: number, h: number) {
    const { ctx, scale } = this, c = Math.cos(turn) * scale, s = Math.sin(turn) * scale, drop = this.sky * scale;
    ctx.setTransform(c, s, -s, c, x * scale, y * scale + drop);
    ctx.drawImage(image, left, top, w, h);
    ctx.setTransform(scale, 0, 0, scale, 0, drop);
  }

  private light(image: Bitmap, x: number, y: number, size: number, alpha = 1) {
    this.ctx.globalAlpha = alpha;
    this.ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
    this.ctx.globalAlpha = 1;
  }

  private number(value: number, glyphs: Bitmap[], x: number, y: number, digits = 1) {
    const text = String(Math.floor(value)).padStart(digits, "0");
    for (const c of text) {
      const glyph = glyphs[+c];
      this.bitmap(glyph, x, y);
      x += (glyph.width / this.scale) * 1.34;
    }
    return x;
  }

  // ── One frame ─────────────────────────────────────────────────────────────
  draw(world: DinoWorld, dt: number, still = false) {
    const { ctx, art, layout } = this;
    if (!art) return;
    const { W, H, ground, px } = layout;
    ctx.clearRect(0, -this.sky, W, H + this.sky);
    ctx.imageSmoothingEnabled = false;

    ctx.globalAlpha = 0.4;
    for (const c of this.clouds) {
      const bitmap = art.clouds[c.type];
      c.x -= (10 + c.type * 5) * dt;
      if (c.x < -bitmap.width / this.scale) { c.x = W + Math.random() * 120; c.y = this.cloudHeight(); }
      this.bitmap(bitmap, c.x, c.y);
    }
    ctx.globalAlpha = 1;
    this.bitmap(art.ground, -((world.t * 180) % (px * 12)), ground);

    for (const p of world.props) if (p.active && p.x - p.w < W) this.prop(world, p, art);
    for (const item of world.items) {
      if (!item.active || item.x > W + 20) continue;
      const bob = Math.sin(world.petClock * 4 + item.seed) * px * 0.8;
      if (item.kind === "coin" || item.kind === "gem") {
        // Spins in a few distinct steps, like a pixel-art coin.
        const turn = Math.abs(Math.cos(world.petClock * (item.kind === "coin" ? 3.4 : 2) + item.at * 5));
        const width = Math.max(0.2, Math.round(turn * 5) / 5);
        this.sprite(item.kind, 0, item.x, item.y + bob, false, width);
      } else {
        const beat = 0.5 + 0.5 * Math.sin(world.petClock * 6);
        if (!world.calm) this.light(item.kind === "shield" ? art.glow : art.ember, item.x, item.y + bob, px * (15 + beat * 4), 0.35 + beat * 0.2);
        this.sprite(item.kind, 0, item.x, item.y + bob);
      }
    }
    for (const e of world.enemies) if (e.active && e.x - e.w < W) this.enemy(world, e, art);
    this.puffs(world);
    this.runners(world, art);
    this.effects(world, art);
    if (!still) this.status(world, art);
  }

  private prop(world: DinoWorld, p: Prop, art: Art) {
    const { ctx, layout: { ground, px } } = this;
    const middle = ground - p.lift - p.h / 2;
    switch (p.kind) {
      case "gap": {
        const left = this.snap(p.x - p.w / 2);
        ctx.clearRect(left, ground - 0.5, p.w, px * 5 + 1);
        this.sprite("gap", 0, p.x, ground + p.h / 2);
        return;
      }
      case "hanging": {
        // It has to hang from something: a small cloud.
        const cloud = art.clouds[2], w = cloud.width / this.scale, h = cloud.height / this.scale;
        this.sprite("hanging", 0, p.x, middle);
        ctx.globalAlpha = 0.9;
        this.bitmap(cloud, p.x - w * 0.95, middle - p.h / 2 - h * 0.7);
        this.bitmap(cloud, p.x - w * 0.05, middle - p.h / 2 - h * 0.7);
        ctx.globalAlpha = 1;
        return;
      }
      case "spring": {
        // Squashes, overshoots and settles.
        const stretch = p.since >= 0 && p.since < 0.6 ? 1 + 0.45 * Math.sin(p.since * 24) * Math.exp(-p.since * 6) : 1;
        this.posed("spring", 0, p.x, ground - (p.h * stretch) / 2, 0, 1, stretch);
        if (p.since < 0) {
          // Arrows rising off it say which way it throws.
          const w = art.labels.up.width / this.scale;
          for (let i = 0; i < 2; i++) {
            const rise = (world.petClock * 1.6 + i * 0.5) % 1;
            ctx.globalAlpha = 1 - rise;
            this.bitmap(art.labels.up, p.x - w / 2, ground - p.h - px * (6 + rise * 12));
          }
          ctx.globalAlpha = 1;
        }
        return;
      }
      case "portal": {
        const pulse = 0.5 + 0.5 * Math.sin(world.petClock * 5);
        this.light(art.glow, p.x, ground - p.h * 0.55, p.h * (1.35 + pulse * 0.2), 0.5);
        this.sprite("portal", 0, p.x, middle);
        this.light(art.glow, p.x, ground - p.h * 0.38, p.h * (0.55 + pulse * 0.12), 0.6);
        return;
      }
      case "mine": {
        const wait = p.at - world.t;
        // Ticks faster as it gets closer.
        if (wait < 2 && Math.floor(world.petClock * (wait < 0.8 ? 14 : 7)) % 2) this.light(art.ember, p.x, middle, p.w * 1.7, 0.8);
        this.sprite("mine", 0, p.x, middle);
        return;
      }
      case "laser": {
        const power = world.beamPower(p), core = middle;
        if (power > 0) {
          const right = p.x - p.w * 0.2, left = p.x - p.w / 2 - world.beam;
          if (power === 1) {
            ctx.fillStyle = goldAlpha(0.35); ctx.fillRect(left, core - px * 1.8, right - left, px * 3.6);
            ctx.fillStyle = GOLD; ctx.fillRect(left, core - px, right - left, px * 2);
            ctx.fillStyle = "#fffbe8"; ctx.fillRect(left, core - px * 0.4, right - left, px * 0.8);
          } else if (Math.floor(world.petClock * 16) % 2) {
            ctx.fillStyle = GOLD; ctx.fillRect(left, core - px * 0.25, right - left, px * 0.5);
          }
        }
        this.sprite("laser", 0, p.x, middle);
        if (power > 0) this.light(art.ember, p.x, core, p.h * (0.6 + power * 0.4), power);
        return;
      }
      default: {
        this.sprite(p.kind, 0, p.x, middle);
        if (PROPS[p.kind].type === "step" && !world.calm) {
          // The arrows light up in turn, in the direction of travel.
          const step = Math.floor(world.petClock * 7) % 3;
          this.light(art.ember, p.x + (step - 1) * p.w * 0.15, middle + p.h * 0.1, px * 9, 0.75);
        }
      }
    }
  }

  private enemy(world: DinoWorld, e: Enemy, art: Art) {
    const { ctx, layout: { ground, px } } = this, spec = ENEMIES[e.kind], flash = e.flash > 0;
    const x = e.x + (e.jolt > 0 ? px : 0);
    const frames = art.frames[e.kind].length;
    if (spec.move === "bounce" || spec.move === "roll") {
      // Quantised turns keep the pixel look.
      this.posed(e.kind, 0, x, e.y, Math.round(e.turn / 0.26) * 0.26, 1, 1, flash);
    } else if (spec.move === "walk" || spec.move === "charge") {
      const braced = e.phase === "windup";
      const rate = braced ? 0 : 5 + spec.speed / 22, beat = Math.floor(e.age * rate) % 4;
      const lean = braced ? 0.07 * e.charge : spec.move === "charge" && e.phase === "attack" ? -0.09 : 0;
      const bob = beat % 2 ? px * 0.5 : 0;
      if (e.curled) this.posed(e.kind, 0, x, e.y + e.h * 0.07, 0, 1.04, 0.86, flash);
      else if (lean) this.posed(e.kind, STRIDE[beat], x, e.y - bob, lean, 1, 1, flash);
      else this.sprite(e.kind, STRIDE[beat], x, e.y - bob, flash);
      if (e.kind === "robo" && e.charge > 0 && e.phase !== "approach") {
        this.light(art.ember, e.x - e.w * 0.36, e.y - e.h * 0.27, px * (8 + 10 * e.charge), 0.4 + 0.5 * e.charge);
      }
    } else if (spec.move === "turret") {
      this.sprite(e.kind, 0, x + (e.charge > 0.9 ? px : 0), e.y, flash);
      if (e.charge > 0 && e.shotsAt.length) {
        // Dashes run along the line of fire before the shot.
        const y = ground - e.h * 0.72, mouth = e.x - e.w / 2;
        ctx.fillStyle = GOLD_LO;
        ctx.globalAlpha = 0.25 + 0.5 * e.charge;
        for (let i = 0; i < 7; i++) {
          const along = ((i + (world.petClock * 3) % 1) / 7) * px * 60;
          ctx.fillRect(this.snap(mouth - along - px * 3), this.snap(y), px * 3, px * 0.8);
        }
        ctx.globalAlpha = 1;
        this.light(art.ember, mouth, y, px * (6 + 10 * e.charge), e.charge);
      }
    } else {
      const drone = e.kind === "drone";
      const beat = Math.floor(e.age * (e.kind === "buzzer" ? 26 : e.kind === "ptera" ? 7 : 9)) % 4;
      const frame = frames === 1 ? 0 : e.phase === "windup" ? 0 : e.phase === "attack" && spec.move === "swoop" ? 1 : FLAP[beat];
      const lean = drone ? Math.sin(e.age * 4) * 0.08 : e.phase === "attack" && spec.move === "swoop" ? -0.16 : 0;
      if (lean) this.posed(e.kind, frame, x, e.y, lean, 1, 1, flash); else this.sprite(e.kind, frame, x, e.y, flash);
      if (drone && e.charge > 0) this.light(art.ember, e.x, e.y + e.h * 0.4, px * (5 + 12 * e.charge), 0.3 + 0.7 * e.charge);
    }
    // How much a tough one has left, once it has been hit.
    if (spec.health > 1 && e.hits > 0 && !flash) {
      const width = px * 5 * spec.health, left = this.snap(e.x - width / 2), y = this.snap(e.y - e.h / 2 - px * 3.5);
      const rest = Math.max(0, 1 - e.hits / (spec.health * this.weapon.rounds));
      ctx.fillStyle = inkAlpha(0.35); ctx.fillRect(left, y, width, px * 1.2);
      ctx.fillStyle = GOLD_LO; ctx.fillRect(left, y, width * rest, px * 1.2);
    }
  }

  /** Dust from the feet, drawn before the runners so it never hides their legs. */
  private puffs(world: DinoWorld) {
    const { ctx } = this, { W } = this.layout;
    ctx.imageSmoothingEnabled = false;
    let color = "";
    for (const b of world.bits) {
      if (!b.active || !b.puff || b.x < -8 || b.x > W + 8) continue;
      const left = 1 - b.age / b.life;
      if (b.color !== color) ctx.fillStyle = color = b.color;
      // Swells as it thins out: a plus sign, the roundest shape there is at this size.
      const wide = this.snap(b.size * (1.5 - 0.7 * left)), arm = wide * 0.5, x = this.snap(b.x), y = this.snap(b.y);
      ctx.globalAlpha = Math.min(0.85, left * 1.3);
      ctx.fillRect(x - wide, y - arm, wide * 2, wide);
      ctx.fillRect(x - arm, y - wide, wide, wide * 2);
    }
    ctx.globalAlpha = 1;
  }

  private runners(world: DinoWorld, art: Art) {
    const { ctx, scale, weapon, layout } = this, { ground, px, dinoW, dinoH, petH } = layout, { hero } = art;
    const x = world.dinoX;
    {
      // The pet: one drawn frame from its strip, shadow first.
      const k = petH / PET_FRAME.tall, cell = PETS[this.skin % PETS.length].cell, sx = art.pet.width / (cell * PET_FRAME.frames), w = cell * k;
      const left = this.snap(world.petX - PET_FRAME.x * k), top = this.snap(ground - petH + world.pet.y - PET_FRAME.y * k);
      const lift = Math.min(1, -world.pet.y / (petH * 1.6)), sw = layout.petW * 0.92 * (1 - 0.45 * lift), sh = (hero.shadow.height / scale) * 0.7 * (1 - 0.45 * lift);
      ctx.drawImage(hero.shadow, world.petX + layout.petW * 0.5 - sw / 2, ground + 1.5 - sh / 2, sw, sh);
      ctx.drawImage(art.pet, world.petFrame * cell * sx, 0, cell * sx, art.pet.height, left, top, w, PET_FRAME.h * k);
    }

    const k = dinoH / TALL, body = BODIES[this.skin], { frame, hold } = world, joint = body.joints[frame], down = world.over > 0;
    const left = this.snap(x - FRAME.x * k), top = this.snap(ground + world.dino.y - (FRAME.sole + FRAME.y) * k + 1);

    // The shadow stays on the ground and shrinks as the dino leaves it.
    const height = Math.min(1, -world.dino.y / (dinoH * 1.6)), sw = (hero.shadow.width / scale) * (1 - 0.45 * height), sh = (hero.shadow.height / scale) * (1 - 0.45 * height);
    ctx.globalAlpha = 1 - 0.65 * height;
    ctx.drawImage(hero.shadow, x + dinoW * 0.47 - sw / 2, ground + 1.5 - sh / 2, sw, sh);
    // Blinks while it cannot be hurt again.
    ctx.globalAlpha = !down && world.safe > 0 && world.stats.hurt && Math.floor(world.safe * 12) % 2 ? 0.35 : 1;

    // Far arm, then the body, then weapon and hands: each a plain copy.
    const { cell, cellW, cellH } = hero, armX = this.snap(x + (joint[0] - ARMS.x) * k), armY = this.snap(ground + world.dino.y + (joint[1] - FRAME.sole - ARMS.y) * k);
    const size = cell / scale;
    if (!down) ctx.drawImage(hero.back, world.aimed * cell, world.stance * cell, cell, cell, armX, armY, size, size);
    ctx.drawImage(hero.frames, (frame % FRAME.columns) * cellW, Math.floor(frame / FRAME.columns) * cellH, cellW, cellH, left, top, cellW / scale, cellH / scale);
    if (!down) ctx.drawImage(hero.front, world.aimed * cell, world.stance * cell, cell, cell, armX, armY, size, size);
    if (down || !weapon.support) ctx.drawImage(hero.loose, looseFor(frame) * cell, 0, cell, cell, armX, armY, size, size);

    if (down) {
      // The weapon slips out of its hands and clatters down in front.
      const fall = Math.min(1, (2.6 - world.over) / 0.42), w = hero.gun.width / scale, h = hero.gun.height / scale;
      const hop = Math.sin(fall * Math.PI) * dinoH * 0.22;
      this.turned(hero.gun, x + dinoW * (0.75 + 0.75 * fall), ground - h * 0.4 - (1 - fall * fall) * dinoH * 0.3 - hop, Math.round(fall * 8) * (Math.PI / 4), -w / 2, -h / 2, w, h);
      return;
    }
    if (world.spark > 0) {
      const m = world.muzzle, light = px * weapon.bolt[1] * 5 * world.sparkSize;
      ctx.globalAlpha = Math.min(1, world.spark / 0.04);
      this.turned(art.glow, hold.x, hold.y, hold.angle, m.x - light * 0.35, m.y - light * 0.35, light * 1.3, light * 0.7);
      ctx.globalAlpha = 1;
    }

    // The bubble flickers for its last second and a half.
    if (world.shield > 0 && (world.shield > 1.5 || Math.floor(world.shield * 9) % 2)) {
      const bubble = (art.bubble.width / scale) * (1 + 0.02 * Math.sin(world.petClock * 7));
      ctx.drawImage(art.bubble, x + dinoW * 0.5 - bubble / 2, ground + world.dino.y - dinoH * 0.5 - bubble / 2, bubble, bubble);
    }
  }

  private effects(world: DinoWorld, art: Art) {
    const { ctx, weapon, scale, layout: { W, H, px } } = this;
    ctx.imageSmoothingEnabled = true;
    const pad = PLASMA_PAD * weapon.bolt[1] * px, bw = art.bolt.width / scale, bh = art.bolt.height / scale;
    for (const s of world.shots) {
      if (!s.active || s.x > W + bw || s.y < -bw - this.sky) continue;
      this.turned(art.bolt, s.x, s.y, s.angle, pad - bw, -bh / 2, bw, bh);
    }
    // Enemy fire is amber with a dark heart, never to be mistaken for plasma.
    for (const b of world.bolts) {
      if (!b.active) continue;
      this.light(art.ember, b.x, b.y, px * (11 + Math.sin(b.age * 40)));
      ctx.fillStyle = "#8f2207"; ctx.fillRect(b.x - px * 1.4, b.y - px * 1.4, px * 2.8, px * 2.8);
      ctx.fillStyle = "#ffd84a"; ctx.fillRect(b.x - px * 0.6, b.y - px * 0.6, px * 1.2, px * 1.2);
    }
    for (const g of world.glows) {
      if (!g.active) continue;
      const progress = g.age / 0.16, size = px * 19 * g.size * (0.65 + 0.5 * progress);
      ctx.globalAlpha = 1 - progress * progress;
      this.turned(art.star, g.x, g.y, g.turn, -size / 2, -size / 2, size, size);
      ctx.globalAlpha = 1;
    }
    ctx.imageSmoothingEnabled = false;

    let color = "";
    for (const b of world.bits) {
      if (!b.active || b.x < -8 || b.x > W + 8) continue;
      const left = 1 - b.age / b.life, size = b.size * (0.4 + 0.6 * left);
      ctx.globalAlpha = Math.min(1, left * 1.8);
      if (b.color !== color) ctx.fillStyle = color = b.color;
      if (b.puff) continue; // drawn behind the runners, see puffs()
      if (b.spark) {
        // A tiny four-pointed twinkle.
        const arm = size * 1.5;
        ctx.fillRect(this.snap(b.x - arm), this.snap(b.y - size * 0.25), arm * 2, size * 0.5);
        ctx.fillRect(this.snap(b.x - size * 0.25), this.snap(b.y - arm), size * 0.5, arm * 2);
      } else {
        ctx.fillRect(this.snap(b.x - size / 2), this.snap(b.y - size / 2), size, size);
      }
    }
    for (const p of world.pops) {
      if (!p.active) continue;
      const progress = p.age / 0.8, y = p.y - progress * px * 11;
      ctx.globalAlpha = Math.min(1, (1 - progress) * 2.5);
      const plus = art.points[10];
      this.bitmap(plus, p.x - px * 6, y);
      this.number(p.value, art.points, p.x - px * 6 + (plus.width / scale) * 1.34, y);
      if (p.name === "shield" || p.name === "speed" || p.name === "heart") this.bitmap(art.labels[p.name], p.x - px * 6, y - px * 7);
    }
    if (world.warp > 0) {
      ctx.globalAlpha = world.warp;
      const reach = W * (0.25 + (0.5 - world.warp) * 2);
      ctx.drawImage(art.glow, world.column - reach / 2, H * 0.6 - reach / 2, reach, reach);
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Hearts, score, best score and running power-ups: beside the scene, or below
   * the ground on small screens. Some twenty small pictures that change a few
   * times a second at most, so they are kept as one and redrawn only then.
   */
  private status(world: DinoWorld, art: Art) {
    const { ctx, scale, layout: { ground, dinoW, dinoH, W, px, rest } } = this, panel = this.panel;
    const flicker = (left: number) => (left <= 0 ? 0 : left < 1.5 && Math.floor(left * 8) % 2 ? 1 : 2);
    const shown = this.shown, best = Math.floor(Math.max(world.best, world.mine ? world.score : 0));
    const next = this.next;
    next[0] = world.hearts; next[1] = Math.floor(world.score); next[2] = best;
    next[3] = flicker(world.shield); next[4] = flicker(world.boost);
    // The bars move in steps of one art pixel.
    next[5] = Math.ceil(world.shield * 4); next[6] = Math.ceil(world.boost * 6);
    next[7] = (world.over > 0 ? 1 : 0) + (world.record ? 2 : 0) + (world.mine ? 4 : 0);
    let same = shown.length === next.length;
    for (let i = 0; same && i < next.length; i++) same = shown[i] === next[i];
    if (!same) {
      for (let i = 0; i < next.length; i++) shown[i] = next[i];
      const pen = panel.getContext("2d");
      if (pen) {
        pen.setTransform(1, 0, 0, 1, 0, 0);
        pen.clearRect(0, 0, panel.width, panel.height);
        pen.setTransform(scale, 0, 0, scale, 0, 0);
        pen.imageSmoothingEnabled = false;
        // The helpers below draw on `ctx`: lend them the panel for a moment.
        this.ctx = pen;
        this.fillPanel(world, art, best);
        this.ctx = ctx;
      }
    }
    this.bitmap(panel, this.panelX, this.panelY);
    if (world.over > 0) {
      const label = art.labels.over, lw = label.width / scale;
      this.bitmap(label, Math.min(W - lw - px * 4, rest + dinoW * 0.4), ground - dinoH * 1.25);
    }
  }

  private fillPanel(world: DinoWorld, art: Art, bestScore: number) {
    const { ctx, scale, layout: { px, hud } } = this;
    const heart = art.frames.heart[0], w = heart.w / scale, h = heart.h / scale;
    const line = art.digits[0].height / scale, middle = px + h / 2;
    let x = 0;
    for (let i = 0; i < MAX_HEARTS; i++) {
      ctx.globalAlpha = i < world.hearts ? 0.95 : 0.18;
      this.sprite("heart", 0, x + w / 2, middle);
      x += w * 1.12;
    }
    ctx.globalAlpha = 0.8;
    x = this.number(world.score, art.digits, x + px * 3, middle - line / 2, 5) + px * 3;
    for (let i = 0; i < 2; i++) {
      const kind = i ? "speed" : "shield", left = i ? world.boost : world.shield, full = i ? 4.5 : 7;
      if (left <= 0) continue;
      ctx.globalAlpha = left < 1.5 && Math.floor(left * 8) % 2 ? 0.3 : 1;
      this.sprite(kind, 0, x + w / 2, middle);
      ctx.fillStyle = "rgba(58, 50, 43, 0.25)"; ctx.fillRect(x, middle + h * 0.72, w, px);
      ctx.fillStyle = i ? "#f59f00" : "#1d9fb0"; ctx.fillRect(x, middle + h * 0.72, w * Math.min(1, left / full), px);
      x += w * 1.4;
    }
    const below = px + h + px * (this.big ? 6 : 4);
    if (hud || world.over > 0 || world.mine) {
      ctx.globalAlpha = 0.6;
      this.bitmap(art.labels.best, 0, below);
      const end = this.number(bestScore, art.digits, art.labels.best.width / scale + px * 3, below, 5);
      if (world.over > 0 && world.record) { ctx.globalAlpha = 1; this.bitmap(art.labels.record, end + px * 4, below); }
    }
  }
}
