"use client";
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { loadDinoSprites, type DinoSprites } from "@/components/dinoSprites";
import s from "./mobile.module.css";

export function MobileDino() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const jump = useRef(0);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false, frame = 0, last = 0, phase = 0, destroyed = false;
    let sprites: DinoSprites | null = null;
    const job = loadDinoSprites("/02_viking_dino.png", "/pets-strip.png");
    function draw(now: number) {
      if (!element || !context) return;
      const width = element.clientWidth, height = element.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (element.width !== Math.round(width * dpr) || element.height !== Math.round(height * dpr)) { element.width = Math.round(width * dpr); element.height = Math.round(height * dpr); }
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);
      context.imageSmoothingEnabled = false;
      const floor = height - 28;
      context.fillStyle = "#d6cdc0";
      for (let i = 0; i < 4; i++) { const x = ((i * 137 + width - phase * .12) % (width + 100)) - 45; context.fillRect(x, 26 + i % 2 * 18, 42, 7); context.fillRect(x + 10, 19 + i % 2 * 18, 21, 7); }
      context.fillStyle = "#b0a18d"; context.fillRect(0, floor, width, 1);
      for (let i = 0; i < width / 25; i++) context.fillRect((i * 29 + width - phase % 29) % width, floor + 7 + i % 2 * 5, 3, 2);
      context.fillStyle = "#796b58";
      for (let i = 0; i < 3; i++) { const x = (width + i * 170 - phase * .65 % (width + 100)) % (width + 100); context.fillRect(x, floor - 20, 4, 20); context.fillRect(x - 6, floor - 15, 6, 3); context.fillRect(x - 6, floor - 23, 3, 10); context.fillRect(x + 3, floor - 12, 7, 3); context.fillRect(x + 8, floor - 19, 3, 10); }
      const bounce = media.matches || pausedRef.current ? 0 : Math.sin(phase * .12) * 2;
      const leap = jump.current && !media.matches ? Math.sin(Math.min(1, (now - jump.current) / 700) * Math.PI) * 42 : 0;
      if (sprites?.dino) { const sprite = sprites.dino, h = 88, w = h * sprite.width / sprite.height; context.drawImage(sprite, width * .3 - w / 2, floor - h + bounce - leap, w, h); }
      if (sprites?.pets.length) { const pet = sprites.pets[Math.floor(phase / 12) % sprites.pets.length]; const h = 40; context.drawImage(pet, width * .65, floor - h - bounce, h * pet.width / pet.height, h); }
    }
    function tick(now: number) { if (now - last >= 50) { phase += Math.min(4, (now - last) / 20); last = now; draw(now); } frame = requestAnimationFrame(tick); }
    function update() { cancelAnimationFrame(frame); draw(performance.now()); if (visible && !document.hidden && !media.matches && !pausedRef.current && sprites) { last = performance.now(); frame = requestAnimationFrame(tick); } }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }); observer.observe(element);
    const resize = new ResizeObserver(update); resize.observe(element);
    element.addEventListener("animation-toggle", update);
    document.addEventListener("visibilitychange", update); media.addEventListener("change", update);
    job.promise.then(loaded => { if (destroyed) { if (loaded.dino && "close" in loaded.dino) loaded.dino.close(); loaded.pets.forEach(p => "close" in p && p.close()); return; } sprites = loaded; update(); }).catch(() => { if (!destroyed) setFailed(true); });
    return () => { destroyed = true; cancelAnimationFrame(frame); job.cancel(); observer.disconnect(); resize.disconnect(); element.removeEventListener("animation-toggle", update); document.removeEventListener("visibilitychange", update); media.removeEventListener("change", update); if (sprites) { if (sprites.dino && "close" in sprites.dino) sprites.dino.close(); sprites.pets.forEach(p => "close" in p && p.close()); } };
  }, []);
  return <div className={s.dinoScene}><div className={s.sceneHeader}><span>Off the clock. On an adventure.</span><button className={s.iconButton} aria-label={paused ? "Play Dino animation" : "Pause Dino animation"} aria-pressed={paused} onClick={() => { pausedRef.current = !paused; setPaused(!paused); canvas.current?.dispatchEvent(new Event("animation-toggle")); }}>{paused ? <Play size={16} /> : <Pause size={16} />}</button></div><button className={s.dinoCanvasButton} aria-label="Make the Dino jump" onClick={() => { jump.current = performance.now(); }}><canvas ref={canvas} aria-hidden="true" />{failed && <span className={s.sceneFallback}>The Dino is taking a break.</span>}</button><span className={s.tapHint}>Tap the scene to jump</span></div>;
}
