"use client";

import { useEffect, useRef } from "react";
import { observeAnimationActivity } from "@/lib/animationActivity";
import { DINO_COUNT, PET_COUNT, WEAPONS, loadSprite, type Weapon } from "./dinoSprites";
import { BODIES } from "./dino/frames";
import { PETS, PET_FRAME } from "./dino/pets";
import { TALL } from "./dino/rig";
import { DinoPainter, samplePalette } from "./dino/painter";
import { DinoWorld, type Layout } from "./dino/world";

/* ═══════════════════════════════════════════════════════════════════════════
   DinoRunner — a miniature arcade game that plays itself until someone joins in.

   The dino runs, jumps and shoots on its own. Space, or a tap on phones and
   tablets, takes over the jumping, and a second press in mid-air jumps again; aiming stays automatic. Left alone for a few
   seconds, the dino carries on by itself.

   This file connects the page to the game. See docs/DINO_GAME.md:
     dino/catalog.ts  what exists and how each object behaves
     dino/world.ts    movement, combat, fairness and difficulty
     dino/rig.ts      how the arms hold the weapon
     dino/hero.ts     prepares the player's frames and arms
     dino/painter.ts  drawing
     dino/atlas.ts    where each sprite sits in world.webp
   ═══════════════════════════════════════════════════════════════════════════ */

const BEST_KEY = "dinoBestScore";
const WEAPON_ORDER: Weapon[] = ["mp5", "ak47", "deagle"];

/** Returns 0, 1, 2 … on successive visits, so each dino and weapon gets a turn. */
function nextInCycle(key: string, count: number) {
  try {
    const index = parseInt(localStorage.getItem(key) ?? "0", 10) || 0;
    localStorage.setItem(key, String(index + 1));
    return index % count;
  } catch {
    return Math.floor(Math.random() * count); // storage blocked
  }
}

/**
 * Prepares a slight, quarter-second rattle of everything on the hero screen.
 * Pieces move one by one because transforming a common parent would unpin the
 * fixed nav and dock. They get their own GPU layers up front: creating those at
 * the moment of the shot froze the page for a fifth of a second.
 */
function prepareShake(canvas: HTMLElement, compact: boolean) {
  const root = canvas.closest("[data-experience]") ?? canvas.closest("main");
  const hero = canvas.closest("section");
  if (!root || !hero) return { shake: () => {}, release: () => {} };
  const pieces = [...root.children, ...hero.children].filter((child): child is HTMLElement => {
    if (!(child instanceof HTMLElement) || child.matches(".grain, .vignette, .grid-overlay")) return false;
    // Every layer costs a little on each frame, so skip the sections below.
    const style = getComputedStyle(child);
    if (child.parentElement !== hero && !["fixed", "sticky"].includes(style.position)) return false;
    // Bars pinned to an edge of the window, like the ticker, stay put: moved even a
    // few pixels they open a gap to the page behind them.
    if (style.position === "fixed") {
      const box = child.getBoundingClientRect();
      if (box.width > window.innerWidth * 0.9 && (box.bottom >= window.innerHeight - 2 || box.top <= 2)) return false;
    }
    // Only elements that already have their own layer order; giving others a
    // transform would change what is drawn on top.
    return parseInt(style.zIndex, 10) > 0 || (compact && child.parentElement === hero);
  });
  const before = pieces.map((piece) => piece.style.willChange);
  pieces.forEach((piece) => { piece.style.willChange = "transform"; });

  const strength = compact ? 3 : 5;
  const frames = [[0, 0], [-1, 0.5], [0.8, -0.6], [-0.55, 0.3], [0.3, -0.2], [0, 0]].map(([x, y]) => ({
    transform: `translate(${x * strength}px, ${y * strength}px)`,
  }));
  let last = -Infinity;
  return {
    shake: () => {
      // Tough visitors take several rounds: a rattle now and then, not a tremor.
      if (performance.now() - last < 1000) return;
      // Leave visitors alone once they have scrolled on or opened a dialog.
      if (!compact && canvas.getBoundingClientRect().bottom < window.innerHeight * 0.45) return;
      if (document.querySelector('[aria-modal="true"], dialog[open]')) return;
      last = performance.now();
      for (const piece of pieces) piece.animate(frames, { duration: 260, easing: "ease-out", composite: "add" });
    },
    release: () => pieces.forEach((piece, i) => { piece.style.willChange = before[i]; }),
  };
}

function readBest() {
  try { return Math.max(0, parseInt(localStorage.getItem(BEST_KEY) ?? "0", 10) || 0); } catch { return 0; }
}
function saveBest(score: number) {
  try { localStorage.setItem(BEST_KEY, String(score)); } catch { /* storage blocked: it lasts for this visit */ }
}

/** Scales everything in the game: characters, objects, weapons, lettering. */
const SIZE = 0.72;

/** Where the ground has always been: this far down the hero. */
const GROUND = 0.78;

/**
 * The playfield. The ground keeps its original place in the composition, along
 * the top of the stats card. It is only ever raised from there, and only by what
 * it takes for the card or the ticker pinned to the window not to cover the
 * track. Reads the page; never changes it.
 */
function findLane(canvas: HTMLElement, H: number, px: number) {
  const hero = canvas.closest("section");
  const card = hero?.querySelector("a[download]")?.parentElement, title = hero?.querySelector("h1");
  // Layout positions, so entrance animations and scroll effects do not matter.
  const topOf = (element: HTMLElement) => {
    let y = 0;
    for (let e: HTMLElement | null = element; e && e !== hero; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
    return y;
  };
  let ticker = 0;
  for (const child of hero?.parentElement?.children ?? []) {
    if (getComputedStyle(child).position !== "fixed") continue;
    const { bottom, width, height } = child.getBoundingClientRect();
    if (width > window.innerWidth * 0.9 && Math.abs(bottom - window.innerHeight) < 3 && height < 120) ticker = Math.max(ticker, height);
  }
  const depth = px * 8; // the track itself and the depth of a gap
  const ground = Math.min(H * GROUND, card ? topOf(card) - depth : H, Math.min(H, window.innerHeight) - ticker - depth);
  const ceiling = title ? topOf(title) + title.offsetHeight + px * 6 : 0;
  return { ground: Math.round(ground), ceiling, hud: { x: 48, y: Math.round(Math.max(ceiling, ground - px * 122)) } };
}

export function DinoRunner({ inline = false, className }: { inline?: boolean; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const weaponName = WEAPON_ORDER[nextInCycle("dinoWeaponIndex", WEAPON_ORDER.length)];
    const weapon = WEAPONS[weaponName];
    const skin = nextInCycle("dinoSkinIndex", DINO_COUNT);

    const rattle = weapon.shake && !still ? prepareShake(canvas, inline) : null;
    const world = new DinoWorld({ weapon, onShot: () => rattle?.shake(), onBest: saveBest });
    world.best = readBest();
    const painter = new DinoPainter(ctx, weapon);
    if (still) world.entrance = 1;
    if (process.env.NEXT_PUBLIC_DINO_QA) Object.assign(canvas, { world }); // for test builds only

    let raf = 0, last = 0, running = false, cancelled = false, drawnFor = "", strain = 0, laneY = 0;
    const keepBest = () => { if (world.mine && world.score > world.best) saveBest(Math.floor(world.score)); };
    window.addEventListener("pagehide", keepBest);

    // ── Layout ──────────────────────────────────────────────────────────────
    const resize = () => {
      const pictures = painter.pictures, area = (!inline && canvas.offsetParent) || canvas, rect = area.getBoundingClientRect();
      if (!pictures || !rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      // Phones draw the whole scene at half size with some extra sky.
      const compact = inline && rect.width < 700;
      const sceneScale = compact ? 0.5 : 1, topInset = compact ? 48 : 0;
      const W = rect.width / sceneScale, H = (rect.height - topInset) / sceneScale;
      const px = SIZE * (compact ? 2.2 : inline || W > 1200 ? 2.5 : 2);
      const lane = inline ? { ground: Math.round(H * GROUND) } : findLane(canvas, H, px);
      // Nothing is drawn below the track on desktop, so the canvas stops there: a
      // quarter less to clear and to blend with the page on every frame.
      const height = inline ? rect.height : Math.min(rect.height, lane.ground + px * 12);
      const deviceWidth = Math.round(rect.width * dpr), deviceHeight = Math.round(height * dpr);
      const key = `${deviceWidth}x${deviceHeight}:${lane.ground}`;
      if (key === drawnFor) return;
      drawnFor = key;

      const dinoH = 34 * px, petH = dinoH * 0.6, gunW = weapon.width * px;
      const petW = petH * (PETS[skin % PETS.length].width / PET_FRAME.tall);
      const layout: Layout = {
        W, H, ...lane, px, inline,
        // On small screens leave enough room on the left for the pet.
        rest: inline ? Math.max(W * 0.12, petW + px * 10 + 12) : W * 0.12,
        dinoW: dinoH * (BODIES[skin].width / TALL), dinoH, petW, petH, skin,
        gunW, gunH: gunW * (pictures.gun.height / pictures.gun.width),
      };
      laneY = lane.ground * sceneScale + topInset;
      const scale = dpr * sceneScale;
      if (!inline) canvas.style.height = `${height}px`;
      canvas.width = deviceWidth;
      canvas.height = deviceHeight;
      ctx.setTransform(scale, 0, 0, scale, 0, topInset * dpr);
      world.setLayout(layout);
      if (still) world.stand();
      painter.resize(layout, scale, topInset / sceneScale, compact);
      painter.draw(world, 0, still); // resizing a canvas clears it
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const elapsed = last ? now - last : 16;
      // High-refresh screens draw every second frame (60–72fps): evenly paced,
      // and half the work for a background decoration.
      if (elapsed < 10) return;
      last = now;
      // Below about 35 frames a second for a while: leave out the decoration.
      strain += ((elapsed > 28 ? 1 : 0) - strain) * 0.04;
      if (strain > 0.7) world.calm = true; else if (strain < 0.15) world.calm = false;
      const dt = Math.min(elapsed, 50) / 1000;
      world.update(dt);
      painter.draw(world, dt);
    };

    // ── Input: Space, or a tap on phones and tablets ────────────────────────
    let press: { x: number; y: number } | null = null;
    const onPointerDown = (event: PointerEvent) => {
      if (event.isPrimary && event.button === 0) press = { x: event.clientX, y: event.clientY };
    };
    const onPointerUp = (event: PointerEvent) => {
      if (press && event.isPrimary && Math.hypot(event.clientX - press.x, event.clientY - press.y) < 12) world.jump();
      press = null;
    };
    const onPointerCancel = () => { press = null; };
    const onSpace = (event: KeyboardEvent) => {
      if (event.code !== "Space" || !running || event.defaultPrevented) return;
      if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      // Fields, buttons, menus and dialogs keep the key.
      const target = event.target as HTMLElement | null;
      if (target !== canvas && target?.closest?.("input, textarea, select, button, summary, audio, video, [contenteditable], [role], [aria-haspopup]")) return;
      if (document.querySelector('[aria-modal="true"], dialog[open]')) return;
      // Once the ground has scrolled into the upper half, Space pages down as usual.
      const lane = canvas.getBoundingClientRect().top + laneY;
      if (target !== canvas && (lane < window.innerHeight * 0.5 || lane > window.innerHeight)) return;
      event.preventDefault();
      if (!event.repeat) world.jump(); // holding the key is one jump
    };
    if (!still && inline) {
      canvas.addEventListener("pointerdown", onPointerDown);
      canvas.addEventListener("pointerup", onPointerUp);
      canvas.addEventListener("pointercancel", onPointerCancel);
    }
    if (!still) window.addEventListener("keydown", onSpace);
    if (!inline) window.addEventListener("resize", resize); // the ticker follows the window, not the hero

    // ── Start-up ────────────────────────────────────────────────────────────
    // Artwork is prepared while the intro plays; the loop starts once it's gone.
    const resizeObserver = new ResizeObserver(resize);
    let stopWatching = () => {};
    Promise.all([
      loadSprite(`hero-${skin + 1}`),
      loadSprite(`buddy-${(skin % PET_COUNT) + 1}`),
      loadSprite(`gun-${weaponName}`),
      loadSprite("world"),
    ])
      .then(([hero, pet, gun, sheet]) => {
        if (cancelled) return;
        painter.pictures = { hero, pet, gun, world: sheet };
        world.palette = samplePalette(sheet);
        resize();
        resizeObserver.observe((!inline && canvas.offsetParent) || canvas);
        if (still) return;
        stopWatching = observeAnimationActivity(canvas, (active) => {
          cancelAnimationFrame(raf);
          last = 0;
          running = active;
          if (active) { resize(); raf = requestAnimationFrame(frame); } else keepBest();
        }, !inline);
      })
      .catch((error) => console.warn("Dino sprites failed to load:", error));

    return () => {
      cancelled = true;
      stopWatching();
      rattle?.release();
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      window.removeEventListener("keydown", onSpace);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pagehide", keepBest);
      keepBest();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerCancel);
    };
  }, [inline]);

  return (
    <canvas
      ref={canvasRef}
      className={className ?? "pointer-events-none absolute inset-0 h-full w-full"}
      // Behind the hero's text, as it has always been; the ground lies above anything opaque.
      style={{ zIndex: 1 }}
      aria-hidden={inline ? undefined : true}
      role={inline ? "button" : undefined}
      tabIndex={inline ? 0 : undefined}
      aria-label={inline ? "Dinosaur game. Tap or press Space to jump, and again in mid-air to jump higher." : undefined}
    />
  );
}
