import { canvasOf, type Bitmap, type WeaponSpec } from "../dinoSprites";
import { BODIES, FRAME } from "./frames";
import { AIMS, ARM, LOOSE, STANCES, elbow, holdAt } from "./rig";

/* Prepares the player at the size it is shown, once per layout: its drawn frames,
   and its arms with the weapon for every direction and stance. A running dino is
   then four plain copies per frame, with nothing turned or resized. */

/** A square around the near shoulder, in source pixels, that holds arms and weapon. */
const REACH = { x: 38, y: 74, size: 156 };

export interface Hero {
  frames: Bitmap; back: Bitmap; front: Bitmap; loose: Bitmap; shadow: Bitmap;
  /** Size in device pixels of a drawn frame, and of a cell of arms. */
  cellW: number; cellH: number; cell: number;
  gun: Bitmap;
}
export const ARMS = REACH;

/** Reduces in halves, which keeps outlines even. */
function shrink(image: HTMLImageElement, sx: number, sy: number, w: number, h: number, toW: number, toH: number): Bitmap {
  const out = canvasOf(toW, toH), ctx = out.getContext("2d");
  if (!ctx) return out;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, sx, sy, w, h, 0, 0, toW, toH);
  return out;
}

export function bakeHero(sheet: HTMLImageElement, gun: HTMLImageElement, skin: number, weapon: WeaponSpec, k: number, gunWidth: number): Hero {
  const body = BODIES[skin], count = body.joints.length, rows = Math.ceil(count / FRAME.columns);
  const fromW = FRAME.w * FRAME.scale, fromH = FRAME.h * FRAME.scale;
  const cellW = Math.round(FRAME.w * k), cellH = Math.round(FRAME.h * k), cell = Math.ceil(REACH.size * k);

  const frames = canvasOf(cellW * FRAME.columns, cellH * rows), f = frames.getContext("2d");
  if (f) {
    f.imageSmoothingEnabled = true; f.imageSmoothingQuality = "high";
    for (let i = 0; i < count; i++) {
      const col = i % FRAME.columns, row = Math.floor(i / FRAME.columns);
      f.drawImage(sheet, col * fromW, row * fromH, fromW, fromH, col * cellW, row * cellH, cellW, cellH);
    }
  }

  // Parts sit in a last row: near upper arm, near forearm, the far ones, then both fists.
  const top = rows * fromH + 2, limb = 48 * FRAME.scale, thick = 24 * FRAME.scale, partW = Math.round(limb), partH = Math.round(thick);
  const parts = [0, 1, 2, 3].map((i) => shrink(sheet, 2 + i * (partW + 2), top, partW, partH, limb * 1.25 * k, thick * 1.25 * k));
  const fists = [0, 1].map((i) => shrink(sheet, 2 + 4 * (partW + 2) + i * (partH + 2), top, partH, partH, thick * 1.25 * k, thick * 1.25 * k));

  const gunW = gunWidth, gunH = (gunW * gun.height) / gun.width; // source pixels
  const small = shrink(gun, 0, 0, gun.width, gun.height, gunW * k, gunH * k);

  const place = (ctx: CanvasRenderingContext2D, image: Bitmap, x: number, y: number, turn: number, ox: number, oy: number) => {
    ctx.save();
    ctx.translate(x * k, y * k); ctx.rotate(turn);
    ctx.drawImage(image, -ox * k, -oy * k);
    ctx.restore();
  };
  const arm = (ctx: CanvasRenderingContext2D, upper: Bitmap, fore: Bitmap, sx: number, sy: number, hx: number, hy: number, tucked = false) => {
    const [ex, ey] = elbow(sx, sy, hx, hy, tucked);
    place(ctx, upper, sx, sy, Math.atan2(ey - sy, ex - sx), 12, 12);
    place(ctx, fore, ex, ey, Math.atan2(hy - ey, hx - ex), 12, 12);
  };

  const back = canvasOf(cell * AIMS, cell * STANCES), front = canvasOf(cell * AIMS, cell * STANCES), loose = canvasOf(cell * LOOSE.length, cell);
  const b = back.getContext("2d"), o = front.getContext("2d"), l = loose.getContext("2d");
  if (!b || !o || !l) return { frames, back, front, loose, shadow: small, cellW, cellH, cell, gun: small };
  for (const ctx of [b, o, l]) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; }

  const [nearX, nearY, farX, farY] = body.joints[0], away = { x: farX - nearX, y: farY - nearY }, hold = { x: 0, y: 0, angle: 0 };
  for (let aim = 0; aim < AIMS; aim++) {
    for (let stance = 0; stance < STANCES; stance++) {
      holdAt(skin, weapon, aim, stance, hold);
      const { x, y, angle } = hold, cos = Math.cos(angle), sin = Math.sin(angle);
      for (const ctx of [b, o]) ctx.setTransform(1, 0, 0, 1, aim * cell + REACH.x * k, stance * cell + REACH.y * k);
      if (weapon.support) {
        const ux = (weapon.support[0] - weapon.grip[0]) * gunW, uy = (weapon.support[1] - weapon.grip[1]) * gunH;
        const hx = x + ux * cos - uy * sin, hy = y + ux * sin + uy * cos;
        // Aiming up, its elbow folds in behind the chest instead of poking out in front.
        arm(b, parts[2], parts[3], away.x, away.y, hx, hy, hy < away.y);
        // The support hand cups the weapon from the far side: under it, fingers showing below.
        place(o, fists[1], hx, hy, angle, 12, 12);
        place(o, small, x, y, angle, weapon.grip[0] * gunW, weapon.grip[1] * gunH);
        arm(o, parts[0], parts[1], 0, 0, x, y);
        place(o, fists[0], x, y, angle, 12, 12);
      } else {
        arm(b, parts[2], parts[3], away.x, away.y, x, y);
        place(o, small, x, y, angle, weapon.grip[0] * gunW, weapon.grip[1] * gunH);
        place(o, fists[1], x, y, angle, 12, 12);
      }
    }
  }
  LOOSE.forEach(([upper, fore], i) => {
    const u = (upper * Math.PI) / 180, d = (fore * Math.PI) / 180;
    l.setTransform(1, 0, 0, 1, i * cell + REACH.x * k, REACH.y * k);
    const ex = Math.cos(u) * ARM, ey = Math.sin(u) * ARM;
    place(l, parts[0], 0, 0, u, 12, 12);
    place(l, parts[1], ex, ey, d, 12, 12);
    place(l, fists[0], ex + Math.cos(d) * ARM, ey + Math.sin(d) * ARM, 0, 12, 12);
  });

  // The shadow that used to be part of the picture, now on the ground where it belongs.
  const shadow = canvasOf(124 * k, 13 * k), g = shadow.getContext("2d");
  if (g) {
    const rowH = Math.max(1, Math.round(2.5 * k)), half = shadow.height / 2;
    g.fillStyle = "rgba(196, 150, 98, 0.55)";
    for (let y = 0; y < shadow.height; y += rowH) {
      const wide = Math.sqrt(Math.max(0, 1 - ((y + rowH / 2 - half) / half) ** 2)) * shadow.width;
      g.fillRect(Math.round((shadow.width - wide) / 2 / rowH) * rowH, y, Math.round(wide / rowH) * rowH, rowH);
    }
  }
  return { frames, back, front, loose, shadow, cellW, cellH, cell, gun: small };
}
