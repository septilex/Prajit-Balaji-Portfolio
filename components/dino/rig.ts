import type { WeaponSpec } from "../dinoSprites";
import { BODIES, MOVES } from "./frames";

/* ═══════════════════════════════════════════════════════════════════════════
   How a dino holds its weapon. Legs, torso, head and tail are drawn frames (see
   frames.ts); the arms reach from each frame's shoulders to the weapon, whatever
   it is pointing at. Everything is in source pixels: a character is 170 tall.
   No drawing here, so the simulation and the painter agree on where the barrel is.
   ═══════════════════════════════════════════════════════════════════════════ */

export const TALL = 170;
/** Joint to joint, for both halves of an arm. */
export const ARM = 20;

const DEGREE = Math.PI / 180, STEP = 7.5 * DEGREE, STEEPEST = -75 * DEGREE;
export const AIMS = 17;
/** Two running stances of the arms, then half and full recoil. */
export const STANCES = 4;
export const LOWEST_AIM = STEEPEST + (AIMS - 1) * STEP;
export const HIGHEST_AIM = STEEPEST;
export const aimIndex = (angle: number) => Math.min(AIMS - 1, Math.max(0, Math.round((angle - STEEPEST) / STEP)));

export interface Hold { x: number; y: number; angle: number }

/** Where the gripping hand is, measured from the near shoulder, and which way the barrel points. */
export function holdAt(skin: number, weapon: WeaponSpec, aim: number, stance: number, out: Hold): Hold {
  const [shoulderX, shoulderY] = BODIES[skin].joints[0], [nearX, nearY, farX, farY] = BODIES[skin].hands;
  const angle = STEEPEST + aim * STEP, kick = stance === 3 ? 1 : stance === 2 ? 0.5 : 0;
  const pistol = !weapon.support;
  out.x = (pistol ? farX + 9 : nearX) - shoulderX;
  out.y = (pistol ? farY - 8 : nearY) - shoulderY;
  // The arms take up part of each step, so the weapon stays steadier than the body.
  if (stance === 1) { out.x += 1.2; out.y -= 2; }
  out.x -= Math.cos(angle) * weapon.kick[0] * kick;
  out.y -= Math.sin(angle) * weapon.kick[0] * kick;
  out.angle = angle - weapon.kick[1] * kick;
  return out;
}

/** The elbow between shoulder and hand, bent downwards, or with `back` towards the body. */
export function elbow(sx: number, sy: number, hx: number, hy: number, back = false): [number, number] {
  const dx = hx - sx, dy = hy - sy, distance = Math.max(1, Math.hypot(dx, dy));
  const rise = (back ? -1 : 1) * Math.sqrt(Math.max(0, ARM * ARM - (distance / 2) ** 2));
  return [sx + dx / 2 - (dy / distance) * rise, sy + dy / 2 + (dx / distance) * rise];
}

/** An arm with nothing to hold: directions of its upper and lower half, in degrees (90 is straight down). */
export const LOOSE: [number, number][] = [
  // Swings against the near leg, one pose per running frame.
  ...Array.from({ length: 8 }, (_, k): [number, number] => {
    const swing = Math.cos((k / 8) * Math.PI * 2);
    return [100 + 36 * swing, 22 + 22 * swing];
  }),
  [62, -18], [148, 62], [20, -48], [8, 24], [-28, 22],
];
/** Which of those goes with each frame. */
const LOOSE_FOR = BODIES[0].joints.map((_, frame) => {
  const { run, shoot, prep, rise, air, fall, land, hit, death } = MOVES;
  const within = (list: readonly number[]) => list.indexOf(frame);
  if (within(run) >= 0) return within(run);
  if (within(shoot) >= 0) return within(shoot);
  if (within(prep) >= 0 || within(land) >= 0) return 0;
  if (within(rise) >= 0 || within(air) >= 0) return 8;
  if (within(fall) >= 0) return 9;
  if (within(hit) >= 0 || frame === death[0]) return 10;
  if (frame === death[1]) return 11;
  return within(death) >= 0 ? 12 : 2;
});
export const looseFor = (frame: number) => LOOSE_FOR[frame];
