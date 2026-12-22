"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import Image from "next/image";
import { Magnetic } from "@/components/ui/Magnetic";
import { observeAnimationActivity } from "@/lib/animationActivity";

/** The description with its key phrases set in orange, a touch heavier. */
function HighlightedDesc({ text, phrases }: { text: string; phrases?: string[] }) {
  if (!phrases?.length) return <>{text}</>;
  const escaped = phrases.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = text.split(new RegExp(`(${escaped.join("|")})`, "g"));
  return (
    <>
      {parts.map((part, i) =>
        phrases.includes(part) ? (
          <span key={i} className="font-medium text-[#f26b1d]">{part}</span>
        ) : (
          part
        )
      )}
    </>
  );
}

/* ─── Types ─────────────────────────────────────────────────────────────────── */

export interface ProjectWheelItem {
  src: string;
  title: string;
  cat?: string;
  desc?: string;
  /** Phrases in desc to pick out in orange. */
  highlights?: string[];
  tags?: string[];
  github?: string;
  link?: string;
  status?: string;
  year?: string;
}

export interface ProjectWheel3DProps {
  items: ProjectWheelItem[];
  autoSpeed?: number;
  autoRotate?: boolean;
}

/* ─── Faceted Curved Project Card ──────────────────────────────────────────── */
/*
 * Each card is three vertical strips of its screenshot, the outer two bent
 * away, so it reads as a curved glass display. The glass shine and rim are
 * painted on the strips themselves: every card is only three 3D surfaces plus
 * its title, where it used to be about twenty-five (back, front, top, bottom
 * and side planes per strip, and floating glows). That kept the browser busy
 * compositing 500+ layers, and the planes cutting through each other flickered.
 *
 * Fading is done on the strips, never on the 3D wrapper: opacity on an
 * element with preserve-3d flattens it, which made cards jump when a project
 * was opened.
 */

const FACETS = 3;
// Progressive Y-rotation per facet: center flat, edges bend away
const FACET_ROTATIONS = [-12, 0, 12];
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
/** How far an opened card comes forward, in px. */
const FOCUS_LIFT = 120;
/** The other cards fade right out while one is open, so nothing shows behind its details. */
const DIMMED = 0;

/** Compute facet center (x, z) so adjacent facets connect edge-to-edge. */
function computeFacetCenters(segW: number) {
  const N = FACET_ROTATIONS.length;
  const mid = Math.floor(N / 2);
  const cx: number[] = new Array(N).fill(0);
  const cz: number[] = new Array(N).fill(0);

  // Walk right from center
  for (let i = mid; i < N - 1; i++) {
    const ti = (FACET_ROTATIONS[i] * Math.PI) / 180;
    const tj = (FACET_ROTATIONS[i + 1] * Math.PI) / 180;
    const rx = cx[i] + (segW / 2) * Math.cos(ti);
    const rz = cz[i] - (segW / 2) * Math.sin(ti);
    cx[i + 1] = rx + (segW / 2) * Math.cos(tj);
    cz[i + 1] = rz - (segW / 2) * Math.sin(tj);
  }

  // Walk left from center
  for (let i = mid; i > 0; i--) {
    const ti = (FACET_ROTATIONS[i] * Math.PI) / 180;
    const tj = (FACET_ROTATIONS[i - 1] * Math.PI) / 180;
    const lx = cx[i] - (segW / 2) * Math.cos(ti);
    const lz = cz[i] + (segW / 2) * Math.sin(ti);
    cx[i - 1] = lx - (segW / 2) * Math.cos(tj);
    cz[i - 1] = lz + (segW / 2) * Math.sin(tj);
  }

  return FACET_ROTATIONS.map((rot, i) => ({ x: cx[i], z: cz[i], rot }));
}

const CurvedProjectCard = React.memo(function CurvedProjectCard({
  item,
  cardWidth,
  cardHeight,
  isFocused,
  dimmed,
}: {
  item: ProjectWheelItem;
  cardWidth: number;
  cardHeight: number;
  isFocused: boolean;
  dimmed: boolean;
}) {
  const segW = cardWidth / FACETS;
  const facets = React.useMemo(() => computeFacetCenters(segW), [segW]);
  const mid = Math.floor(FACETS / 2);
  const fade = `opacity 0.6s ${EASE}`;

  return (
    <div
      className="relative cursor-pointer"
      style={{ width: `${cardWidth}px`, height: `${cardHeight}px`, transformStyle: "preserve-3d" }}
    >
      {facets.map((f, i) => {
        const isFirst = i === 0;
        const isLast = i === FACETS - 1;
        const x = isFocused ? (i - mid) * segW - segW / 2 : f.x - segW / 2;
        const z = isFocused ? 0 : f.z;
        const rot = isFocused ? 0 : f.rot;
        return (
          <div
            key={i}
            className="absolute top-0 overflow-hidden"
            style={{
              width: `${segW + 1.5}px`,
              height: "100%",
              left: "50%",
              borderRadius: isFirst ? "16px 0 0 16px" : isLast ? "0 16px 16px 0" : "0",
              transform: `translate3d(${x}px, 0, ${z}px) rotateY(${rot}deg)`,
              opacity: dimmed ? DIMMED : 1,
              transition: `transform 0.8s ${EASE}, ${fade}`,
              backfaceVisibility: "hidden",
              background: "#1a1612",
            }}
          >
            {/* This strip's slice of the screenshot */}
            <div className="absolute top-0 h-full" style={{ width: `${cardWidth}px`, left: `${-i * segW}px` }}>
              <Image
                src={item.src}
                alt={i === 0 ? item.title : ""}
                fill
                loading="eager"
                draggable={false}
                sizes="(max-width: 767px) 280px, (max-width: 1904px) 42vw, 800px"
                className="object-fill"
              />
            </div>
            {/* Glass: a shine across the top, a warm rim below, a light edge all round */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                borderRadius: "inherit",
                background: `linear-gradient(175deg,
                  rgba(255,255,255,0.10) 0%,
                  rgba(255,255,255,0.03) 18%,
                  transparent 40%,
                  transparent 78%,
                  rgba(255,200,150,0.06) 100%)`,
                boxShadow: `inset 0 1px 0 rgba(255,255,255,0.35),
                  inset 0 -2px 0 rgba(200,140,80,0.28)${isFirst ? ", inset 1px 0 0 rgba(255,230,205,0.35)" : ""}${isLast ? ", inset -1px 0 0 rgba(255,230,205,0.35)" : ""}`,
              }}
            />
          </div>
        );
      })}

      {/* Title under the card, in one piece; hidden while the card is open */}
      <div
        className="pointer-events-none absolute left-0 top-full mt-6 flex w-full flex-col items-center md:mt-8"
        style={{ opacity: isFocused ? 0 : dimmed ? DIMMED : 1, transition: fade }}
      >
        <h3 className="font-researcher text-[14px] md:text-[18px] font-black uppercase tracking-[0.25em] text-[#f2ece1] dark:text-[#f2ece1] light:text-[#1a1612] drop-shadow-[0_0_10px_rgba(255,138,61,0.3)]">
          {item.title}
        </h3>
        {item.cat && (
          <p className="mt-1.5 font-syne text-[10px] md:text-[12px] font-bold uppercase tracking-[0.1em] text-[#ff8a3d]/80">
            {item.cat}
          </p>
        )}
      </div>
    </div>
  );
});

/** Opens a link in a new tab without the click reaching the wheel. */
function stop(e: React.SyntheticEvent) {
  e.stopPropagation();
}


/* ─── Main Wheel Component ──────────────────────────────────────────────────── */

const glassStyles = `
  /* Opening a project: its name, category, description and buttons each fade
     in, rise and come into focus one after another. Closing plays it in
     reverse, faster. --i is each piece's place in the order (0-3).
     Keyframes, not transitions: the pieces first render already open, and a
     transition has no earlier state to start from. */
  @keyframes pw-in {
    from { opacity: 0; transform: translate3d(0, 14px, 0); filter: blur(6px); }
    to   { opacity: 1; transform: none; filter: blur(0); }
  }
  @keyframes pw-out {
    from { opacity: 1; transform: none; filter: blur(0); }
    to   { opacity: 0; transform: translate3d(0, -8px, 0); filter: blur(4px); }
  }
  [data-open="true"] .pw-item {
    animation: pw-in 0.85s cubic-bezier(0.16, 1, 0.3, 1) both;
    animation-delay: calc(280ms + var(--i, 0) * 110ms);
  }
  [data-open="false"] .pw-item {
    animation: pw-out 0.3s cubic-bezier(0.4, 0, 1, 1) both;
    animation-delay: calc((3 - var(--i, 0)) * 45ms);
  }
  @media (prefers-reduced-motion: reduce) {
    [data-open="true"] .pw-item, [data-open="false"] .pw-item { animation-duration: 0.01s; animation-delay: 0s; }
  }

  .glass-btn-white {
    cursor: pointer;
    color: #000000;
    background: linear-gradient(180deg, rgba(255,255,255,0.7) 0%, rgba(220,220,220,0.4) 100%);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(0,0,0,0.1);
    border-top: 1px solid rgba(255,255,255,0.9);
    box-shadow: 
      inset 0 1px 1px rgba(255,255,255,1),
      inset 0 -2px 6px rgba(0,0,0,0.15),
      0 6px 0px rgba(170,170,170,0.6),
      0 6px 4px rgba(255,255,255,0.3),
      0 14px 20px rgba(0,0,0,0.15),
      0 0 15px rgba(255,255,255,0.4);
    /* A tight black halo thickens the thin letters so they read as solid black */
    font-weight: 700;
    text-shadow: 0 0 1px rgba(0,0,0,0.9), 0 0 5px rgba(0,0,0,0.35);
    transition: transform 0.15s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.25s cubic-bezier(0.4, 0, 0.2, 1), text-shadow 0.25s, color 0.25s, background 0.3s;
    margin-bottom: 6px;
  }
  .glass-btn-white:hover {
    color: #ffffff;
    background: linear-gradient(180deg, rgba(255,255,255,0.85) 0%, rgba(240,240,240,0.5) 100%);
    border-top: 1px solid rgba(255,255,255,1);
    box-shadow: 
      inset 0 1px 2px rgba(255,255,255,1),
      inset 0 -2px 6px rgba(0,0,0,0.15),
      0 6px 0px rgba(170,170,170,0.6),
      0 6px 6px rgba(255,255,255,0.5),
      0 16px 25px rgba(0,0,0,0.2),
      0 0 35px rgba(255,255,255,0.8);
    text-shadow: 0 0 12px rgba(255,255,255,1), 0 0 20px rgba(255,255,255,0.8);
  }
  .glass-btn-white:active {
    transform: translateY(6px);
    box-shadow: 
      inset 0 1px 1px rgba(255,255,255,0.8),
      inset 0 -1px 4px rgba(0,0,0,0.1),
      0 0px 0px rgba(170,170,170,0.6),
      0 0px 0px rgba(255,255,255,0.3),
      0 4px 10px rgba(0,0,0,0.1),
      0 0 20px rgba(255,255,255,0.6);
  }

  /* Reflection highlights */
  .glass-btn-white::before {
    content: '';
    position: absolute;
    top: 0;
    left: 8%;
    right: 8%;
    height: 40%;
    background: linear-gradient(180deg, rgba(255,255,255,0.15) 0%, transparent 100%);
    border-radius: 50px 50px 0 0;
    pointer-events: none;
  }
  .glass-btn-white::before {
    background: linear-gradient(180deg, rgba(255,255,255,0.6) 0%, transparent 100%);
  }
`;

export function ProjectWheel3D({
  items,
  autoSpeed = 8,
  autoRotate = true,
}: ProjectWheel3DProps) {
  /* ── Responsive sizing ─────────────────────────────────────────────────── */
  const [dims, setDims] = useState({ w: 1200, h: 700 });
  useEffect(() => {
    const update = () =>
      setDims({ w: window.innerWidth, h: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const isMobile = dims.w < 768;

  // Wide radius — gentle bracelet curvature (DON'T change)
  const radius = isMobile ? 500 : Math.min(dims.w * 0.65, 1200);
  // Card dimensions stay large (DON'T change)
  const cardWidth = isMobile ? 280 : Math.min(dims.w * 0.42, 800);
  const cardHeight = cardWidth * 0.62;

  // Dynamically duplicate items to form a dense, continuous horizontal bracelet
  const displayItems = React.useMemo(() => {
    const targetGap = isMobile ? 15 : 25;
    const targetChord = cardWidth + targetGap;
    const val = targetChord / (2 * radius);
    const idealTheta = 2 * Math.asin(Math.min(val, 1)) * (180 / Math.PI);
    const idealCount = Math.max(items.length, Math.round(360 / idealTheta));

    let arr = [...items];
    while (arr.length < idealCount) {
      arr = [...arr, ...items];
    }
    return arr.slice(0, idealCount);
  }, [items, isMobile, cardWidth, radius]);

  const count = displayItems.length;
  const angleStep = 360 / count;

  /* ── Rotation state — all ref-based to avoid React re-renders ────────── */
  const rotationRef = useRef(0);       // current visual rotation
  const targetRotation = useRef(0);    // where we're easing toward
  const velocityRef = useRef(0);       // angular velocity for momentum
  const rafRef = useRef<number>(0);
  const lastTime = useRef(0);
  const isDragging = useRef(false);
  const wasDragged = useRef(false);
  const dragStartX = useRef(0);
  const dragPrevX = useRef(0);
  const dragStartRotation = useRef(0);
  const lastInteraction = useRef(0);
  const cylinderRef = useRef<HTMLDivElement>(null);
  const focusedRef = useRef<number | null>(null);

  /* ── Focused project ───────────────────────────────────────────────────── */
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  // The panel keeps showing the last project while it fades out.
  const [shownIndex, setShownIndex] = useState<number | null>(null);
  useEffect(() => {
    focusedRef.current = focusedIndex;
  }, [focusedIndex]);

  /* ── Animation loop — direct DOM writes, zero React re-renders ─────── */
  useEffect(() => {
    // Smoothing factor: lower = smoother/slower easing
    const SMOOTHING = 0.08;
    // Momentum friction: how fast velocity decays (0–1, lower = longer glide)
    const FRICTION = 0.94;
    // Velocity threshold below which we stop applying momentum
    const VEL_EPSILON = 0.01;
    // A card further round than this is off the edge of the screen (or behind).
    const VISIBLE_ANGLE = 80;
    const shown: boolean[] = [];

    const tick = (time: number) => {
      if (!lastTime.current) lastTime.current = time;
      const rawDt = (time - lastTime.current) / 1000;
      const dt = Math.min(rawDt, 0.05); // cap at 50ms to prevent jumps
      lastTime.current = time;

      // Auto-rotate when idle
      if (
        autoRotate &&
        !isDragging.current &&
        focusedRef.current === null &&
        performance.now() - lastInteraction.current > 1500
      ) {
        targetRotation.current -= autoSpeed * dt;
      }

      // Apply momentum when not dragging and velocity is significant
      if (!isDragging.current && Math.abs(velocityRef.current) > VEL_EPSILON) {
        targetRotation.current += velocityRef.current * dt * 60;
        velocityRef.current *= Math.pow(FRICTION, dt * 60);
        if (Math.abs(velocityRef.current) < VEL_EPSILON) {
          velocityRef.current = 0;
        }
      }

      // Frame-rate-independent exponential interpolation
      const frameSmoothing = 1 - Math.pow(1 - SMOOTHING, dt * 60);
      const diff = targetRotation.current - rotationRef.current;
      const settled = Math.abs(diff) < 0.0005;
      if (settled) rotationRef.current = targetRotation.current;
      else rotationRef.current += diff * frameSmoothing;

      // Direct DOM write — only when the wheel actually moved
      const cylinder = cylinderRef.current;
      if (cylinder && !settled) {
        cylinder.style.transform = `translate(-50%, -50%) translateZ(-${radius}px) rotateY(${rotationRef.current}deg)`;

        // Cards facing away or off screen are not drawn at all.
        const children = cylinder.children;
        const step = 360 / children.length;
        for (let i = 0; i < children.length; i++) {
          let angle = (rotationRef.current + i * step) % 360;
          if (angle < 0) angle += 360;
          if (angle > 180) angle -= 360;
          const visible = Math.abs(angle) < VISIBLE_ANGLE;
          if (shown[i] !== visible) {
            shown[i] = visible;
            (children[i] as HTMLElement).style.visibility = visible ? "visible" : "hidden";
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };
    const scene = cylinderRef.current?.parentElement;
    if (!scene) return;
    const stopObserving = observeAnimationActivity(scene, (active) => {
      cancelAnimationFrame(rafRef.current);
      lastTime.current = 0;
      if (active) rafRef.current = requestAnimationFrame(tick);
    });
    return () => {
      stopObserving();
      cancelAnimationFrame(rafRef.current);
    };
  }, [autoRotate, autoSpeed, radius, count]);

  const close = useCallback(() => setFocusedIndex(null), []);

  /* ── Pointer handlers with velocity tracking ───────────────────────────── */
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (focusedRef.current !== null) {
      setFocusedIndex(null);
      return;
    }
    isDragging.current = true;
    wasDragged.current = false;
    velocityRef.current = 0; // kill momentum on grab
    dragStartX.current = e.clientX;
    dragPrevX.current = e.clientX;
    dragStartRotation.current = targetRotation.current;
    lastInteraction.current = performance.now();
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDragging.current) return;
    const dx = e.clientX - dragStartX.current;
    const frameDx = e.clientX - dragPrevX.current;
    dragPrevX.current = e.clientX;
    if (Math.abs(dx) > 5) wasDragged.current = true;
    targetRotation.current = dragStartRotation.current + dx * 0.18;
    // Track velocity from frame-to-frame mouse delta
    velocityRef.current = frameDx * 0.04;
    lastInteraction.current = performance.now();
  }, []);

  const handlePointerUp = useCallback(() => {
    isDragging.current = false;
    // Momentum continues via velocityRef in the animation loop
  }, []);

  // Only a sideways swipe turns the wheel. Scrolling the page past it used to
  // spin it as well, while the page moved.
  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    targetRotation.current -= e.deltaX * 0.06;
    velocityRef.current = 0;
    lastInteraction.current = performance.now();
  }, []);

  const handleCardClick = useCallback(
    (index: number) => {
      if (wasDragged.current) return;

      // If ANY card is already focused, do not open a new one.
      // The onPointerDown handler on the container will handle dismissing it.
      if (focusedRef.current !== null) {
        if (focusedRef.current === index) setFocusedIndex(null);
        return;
      }

      velocityRef.current = 0; // kill momentum on click

      // Calculate the angle needed to center this card
      const targetAngle = -index * angleStep;

      // Find the shortest path to the target angle to prevent spinning the long way around
      const current = targetRotation.current;
      let diff = (targetAngle - current) % 360;
      if (diff > 180) diff -= 360;
      else if (diff < -180) diff += 360;

      targetRotation.current = current + diff;

      lastInteraction.current = performance.now();
      setFocusedIndex(index);
      setShownIndex(index);
    },
    [angleStep]
  );

  // Escape closes an open project.
  useEffect(() => {
    if (focusedIndex === null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focusedIndex, close]);

  /* ── Camera ────────────────────────────────────────────────────────────── */
  const perspective = isMobile ? 1200 : 1800;
  // The open card's size on screen, and where that leaves room for its details.
  const openWidth = (cardWidth * perspective) / (perspective - FOCUS_LIFT);
  const openHeight = (cardHeight * perspective) / (perspective - FOCUS_LIFT);
  // Space on each side of the open card. The details column (left) and the
  // description (right) sit PANEL_GAP away from it and grow to fill it; the
  // right column also keeps ~100px clear of the fixed social dock.
  const PANEL_GAP = 56;
  const sideRoom = dims.w / 2 - openWidth / 2;
  const panelWidth = Math.min(380, sideRoom - PANEL_GAP - 24);
  const descWidth = Math.min(340, sideRoom - PANEL_GAP - 100);
  const panelBeside = !isMobile && panelWidth >= 240;
  const descBeside = panelBeside && descWidth >= 240;
  const open = focusedIndex !== null;
  const panel = shownIndex !== null ? displayItems[shownIndex] : null;

  return (
    <div className="relative w-full">
      <style>{glassStyles}</style>
      {/* 3D Scene — straight-on camera */}
      <div
        className="relative mx-auto select-none py-10"
        style={{
          width: "100%",
          height: `${cardHeight + (isMobile || !panelBeside ? 260 : 200)}px`,
          perspective: `${perspective}px`,
          perspectiveOrigin: "50% 50%",
          cursor: "grab",
          touchAction: "pan-y",
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={handleWheel}
      >
        {/* Click anywhere on the container background to reset focus */}
        <div className="absolute inset-0 z-0" onClick={close} />

        {/* Rotating cylinder — transform driven by rAF via ref, not React state */}
        <div
          ref={cylinderRef}
          className="absolute left-1/2 top-1/2 z-10"
          style={{
            width: 0,
            height: 0,
            transformStyle: "preserve-3d",
            willChange: "transform",
            transform: `translate(-50%, -50%) translateZ(-${radius}px) rotateY(0deg)`,
          }}
        >
          {displayItems.map((item, i) => {
            const isFocused = focusedIndex === i;
            return (
              <div
                key={i}
                className="absolute"
                style={{
                  width: `${cardWidth}px`,
                  height: `${cardHeight}px`,
                  left: `${-cardWidth / 2}px`,
                  top: `${-cardHeight / 2}px`,
                  transformStyle: "preserve-3d",
                  transform: `rotateY(${i * angleStep}deg) translateZ(${radius + (isFocused ? FOCUS_LIFT : 0)}px)`,
                  transition: `transform 0.8s ${EASE}`,
                  pointerEvents: open && !isFocused ? "none" : "auto",
                }}
                onPointerDown={(e) => {
                  if (isFocused) e.stopPropagation();
                }}
                onClick={(e) => {
                  e.stopPropagation(); // prevent background click from triggering
                  handleCardClick(i);
                }}
              >
                <CurvedProjectCard
                  item={item}
                  cardWidth={cardWidth}
                  cardHeight={cardHeight}
                  isFocused={isFocused}
                  dimmed={open && !isFocused}
                />
              </div>
            );
          })}
        </div>

        {/* ── The open project's details: ordinary, sharp text beside the card ── */}
        <div
          className={`absolute z-40 flex flex-col ${panelBeside ? "items-end text-right" : "items-center text-center"}`}
          style={{
            width: panelBeside ? `${panelWidth}px` : "min(320px, 90%)",
            ...(panelBeside
              ? { top: "50%", right: `calc(50% + ${openWidth / 2 + PANEL_GAP}px)` }
              : { top: `calc(50% + ${openHeight / 2 + 18}px)`, left: "50%" }),
            transform: panelBeside ? "translateY(-50%)" : "translateX(-50%)",
            visibility: open ? "visible" : "hidden",
            // Stays visible until the pieces inside have faded out.
            transition: open ? "visibility 0s" : "visibility 0s 0.45s",
            pointerEvents: open ? "auto" : "none",
          }}
          onPointerDown={stop}
          onPointerUp={stop}
          onClick={stop}
          aria-hidden={!open}
          data-open={open}
        >
          {panel && (
            <>
              <h3 style={{ "--i": 0 } as React.CSSProperties} className="pw-item font-researcher text-[18px] md:text-[26px] font-black uppercase tracking-[0.25em] text-[#f2ece1] dark:text-[#f2ece1] light:text-[#1a1612] drop-shadow-[0_0_15px_rgba(255,138,61,0.35)] leading-tight">
                {panel.title}
              </h3>
              {panel.cat && (
                <p style={{ "--i": 1 } as React.CSSProperties} className="pw-item mt-2 font-syne text-[12px] md:mt-3 md:text-[18px] font-bold uppercase tracking-[0.15em] text-[#ff8a3d]">
                  {panel.cat}
                </p>
              )}
              {panel.desc && !descBeside && (
                <p style={{ "--i": 2 } as React.CSSProperties} className="pw-item mt-3 line-clamp-3 font-syne text-[13px] md:text-[15px] leading-relaxed text-[#3a322b]">
                  <HighlightedDesc text={panel.desc} phrases={panel.highlights} />
                </p>
              )}
              <div style={{ "--i": 3 } as React.CSSProperties} className={`pw-item mt-5 md:mt-7 flex gap-3 ${panelBeside ? "flex-col items-end" : "flex-row items-center justify-center"}`}>
                {panel.link && !descBeside && (
                  <Magnetic strength={0.3}>
                    <a
                      href={panel.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      tabIndex={open ? 0 : -1}
                      className="glass-btn-white relative z-50 inline-flex items-center gap-2 rounded-full px-6 py-2.5 md:px-8 md:py-3 font-researcher text-[9px] md:text-[12px] uppercase tracking-widest cursor-pointer select-auto"
                    >
                      Vercel / Live
                    </a>
                  </Magnetic>
                )}
                {panel.github && (
                  <Magnetic strength={0.3}>
                    <a
                      href={panel.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      tabIndex={open ? 0 : -1}
                      className="glass-btn-white relative z-50 inline-flex items-center gap-2 rounded-full px-6 py-2.5 md:px-8 md:py-3 font-researcher text-[9px] md:text-[12px] uppercase tracking-widest cursor-pointer select-auto"
                    >
                      GitHub
                    </a>
                  </Magnetic>
                )}
              </div>
            </>
          )}
        </div>

        {/* ── The open project's description, in its own column on the card's right ── */}
        {descBeside && (
          <div
            className="absolute z-40 text-left"
            style={{
              width: `${descWidth}px`,
              top: "50%",
              left: `calc(50% + ${openWidth / 2 + PANEL_GAP}px)`,
              transform: "translateY(-50%)",
              visibility: open ? "visible" : "hidden",
              transition: open ? "visibility 0s" : "visibility 0s 0.45s",
              pointerEvents: open ? "auto" : "none",
            }}
            onPointerDown={stop}
            onPointerUp={stop}
            onClick={stop}
            aria-hidden={!open}
            data-open={open}
          >
            {panel?.desc && (
              <p style={{ "--i": 2 } as React.CSSProperties} className="pw-item font-syne text-[17px] leading-[1.65] text-[#3a322b]">
                <HighlightedDesc text={panel.desc} phrases={panel.highlights} />
              </p>
            )}
            {panel?.link && (
              <div style={{ "--i": 3 } as React.CSSProperties} className="pw-item mt-6">
                <Magnetic strength={0.3}>
                  <a
                    href={panel.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={open ? 0 : -1}
                    className="glass-btn-white relative z-50 inline-flex items-center gap-2 rounded-full px-6 py-2.5 md:px-8 md:py-3 font-researcher text-[9px] md:text-[12px] uppercase tracking-widest cursor-pointer select-auto"
                  >
                    Vercel / Live
                  </a>
                </Magnetic>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ProjectWheel3D;
