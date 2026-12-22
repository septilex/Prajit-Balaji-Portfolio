"use client";
import { CREDENTIALS, type Credential } from "@/lib/portfolio";

import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, CheckCircle2 } from "lucide-react";
import Image from "next/image";

/** Delay before a hover switches the panel, so sweeping across the ticker
 *  doesn't swap through every certificate on the way. */
const HOVER_INTENT_MS = 70;

function SplitCaps({ text, gap = "mr-2" }: { text: string; gap?: string }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((w, i) => (
        <React.Fragment key={i}>
          <span className="inline-block">
            <span className="text-[1.25em] leading-none">{w.charAt(0)}</span>
            <span>{w.slice(1)}</span>
          </span>
          {i < words.length - 1 && <span className={gap}></span>}
        </React.Fragment>
      ))}
    </>
  );
}

const TickerItem = memo(function TickerItem({
  cred,
  isActive,
  onSelect,
  onHover,
  onLeave,
}: {
  cred: Credential;
  isActive: boolean;
  onSelect: (id: Credential["id"]) => void;
  onHover: (id: Credential["id"]) => void;
  onLeave: () => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(cred.id)}
      onFocus={() => onSelect(cred.id)}
      onMouseEnter={() => onHover(cred.id)}
      onMouseLeave={onLeave}
      aria-pressed={isActive}
      className={`group relative flex items-center gap-4 whitespace-nowrap transition-[opacity,transform] duration-300 outline-none ${
        isActive ? "opacity-100 scale-105" : "opacity-40 hover:opacity-80"
      }`}
    >
      {/* Active Indicator Dot */}
      <div className={`relative flex items-center justify-center h-2 w-2 transition-opacity duration-300 ${isActive ? "opacity-100" : "opacity-0"}`}>
        <div className="h-full w-full rounded-full bg-[#ff8a3d] shadow-[0_0_12px_rgba(255,138,61,0.6)]"></div>
        {isActive && <div className="absolute inset-0 rounded-full border border-[#ff8a3d]/40 animate-ping"></div>}
      </div>

      <span className={`font-syne uppercase text-2xl md:text-3xl font-semibold tracking-tight transition-colors duration-300 flex items-center ${
        isActive ? "text-[#110e0c]" : "text-[#8c7d6e]"
      }`}>
        <SplitCaps text={cred.tickerLabel} />
      </span>
    </button>
  );
});

const CredentialPanel = memo(function CredentialPanel({
  cred,
  isActive,
}: {
  cred: Credential;
  isActive: boolean;
}) {
  return (
    <div
      aria-hidden={!isActive}
      inert={!isActive}
      className={`[grid-area:1/1] grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start lg:items-center transition-[opacity,transform,visibility] ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isActive
          ? "opacity-100 translate-y-0 visible duration-300"
          : "opacity-0 translate-y-2 invisible pointer-events-none duration-200"
      }`}
    >
      {/* Left: Certificate Image Container (50%) */}
      <div className="relative group">
        <div className="relative rounded-[1.5rem] overflow-hidden bg-white shadow-[0_15px_40px_rgba(0,0,0,0.06),0_0_0_1px_rgba(0,0,0,0.04)] transition-transform duration-500 ease-out group-hover:scale-[1.01]">
          <div className="relative aspect-[1.4/1] w-full bg-[#fdfdfc]">
            {/* Fallback pattern while loading */}
            <div className="absolute inset-0 opacity-[0.03] bg-[radial-gradient(#110e0c_1px,transparent_1px)] [background-size:20px_20px]"></div>

            <Image
              src={cred.imageSrc}
              alt={cred.title}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover relative z-10 transition-transform duration-700 group-hover:scale-105"
            />
          </div>
        </div>
      </div>

      {/* Right: Details (50%) */}
      <div className="flex flex-col space-y-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-[10px] md:text-xs font-bold tracking-[0.2em] uppercase text-[#ff8a3d] font-researcher">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>VERIFIED • {cred.date.split(" ").pop()}</span>
          </div>

          <h3 className="font-syne uppercase text-3xl sm:text-4xl md:text-5xl font-bold leading-[1.05] tracking-tight text-[#110e0c] flex flex-wrap items-baseline gap-x-3 gap-y-1">
            {cred.title.split(" ").map((w, i) => (
              <span key={i} className="inline-block">
                <span className="text-[1.25em] leading-none">{w.charAt(0)}</span>
                <span>{w.slice(1)}</span>
              </span>
            ))}
          </h3>

          <p className="font-syne text-lg md:text-xl font-medium text-[#8c7d6e]">
            Issued by <span className="text-[#110e0c]">{cred.issuer}</span>
          </p>
        </div>

        <div className="w-16 h-[2px] bg-gradient-to-r from-[#ff8a3d] to-transparent opacity-40"></div>

        <div className="space-y-6">
          <p className="font-syne text-base md:text-lg leading-[1.6] text-[#6b6054] font-normal">
            {cred.description}
          </p>

          <div className="space-y-3 pt-2">
            <h4 className="text-[11px] font-bold tracking-[0.15em] uppercase text-[#8c7d6e] font-researcher">Skills Validated</h4>
            <div className="flex flex-wrap gap-2">
              {cred.skills.map(skill => (
                <span key={skill} className="px-3 py-1.5 rounded-lg border border-[#e6e0d8] bg-white text-xs md:text-sm text-[#110e0c] shadow-sm transition-colors duration-300 hover:border-[#ff8a3d]/40 hover:text-[#ff8a3d]">
                  <span className="font-syne uppercase font-bold tracking-wider flex items-baseline gap-x-1">
                    <SplitCaps text={skill} gap="mr-1" />
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {cred.verifyUrl && (
          <div className="pt-4">
            <a
              href={cred.verifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative inline-flex items-center gap-2 px-6 py-3 md:px-8 md:py-4 rounded-full bg-[#ff8a3d] text-white font-bold text-sm tracking-wide transition-[background-color,transform] duration-300 hover:bg-[#e8742c] hover:scale-105 overflow-hidden"
            >
              <span className="relative z-10 flex items-center gap-2">
                Verify Credential
                <ExternalLink className="w-4 h-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 translate-x-[-100%] group-hover:animate-[shimmer_1.5s_infinite] pointer-events-none"></div>
            </a>
          </div>
        )}
      </div>
    </div>
  );
});

export function Credentials() {
  const [activeId, setActiveId] = useState(CREDENTIALS[0].id);
  const [inView, setInView] = useState(true);
  const sectionRef = useRef<HTMLElement>(null);
  const hoverTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(hoverTimer.current);
    };
  }, []);

  const select = useCallback((id: Credential["id"]) => {
    window.clearTimeout(hoverTimer.current);
    setActiveId(id);
  }, []);

  const hover = useCallback((id: Credential["id"]) => {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setActiveId(id), HOVER_INTENT_MS);
  }, []);

  const cancelHover = useCallback(() => {
    window.clearTimeout(hoverTimer.current);
  }, []);

  return (
    <section ref={sectionRef} id="credentials" className="relative mx-auto w-full pt-16 pb-20 md:pt-20 md:pb-24 z-10 block min-h-[90vh]">
      {/* Background soft glow (radial gradient instead of a large CSS blur) */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-[radial-gradient(circle,rgba(255,138,61,0.035)_0%,transparent_70%)] pointer-events-none"></div>

      <div className="mx-auto max-w-[1600px] px-6 md:px-12 relative z-10 w-full">
        <div className="mb-6 flex items-center gap-4 text-[10px] uppercase tracking-[0.3em] text-[#8c7d6e] font-researcher">
          <span>07</span>
          <span className="h-px w-12 bg-[#ff8a3d]/40"></span>
          <span className="text-[#ff8a3d] font-black text-[13px] md:text-[15px] tracking-[0.4em]">Credentials</span>
        </div>

        <h2 className="font-syne uppercase max-w-5xl text-[clamp(1.5rem,3.5vw,4rem)] font-black leading-[0.9] tracking-[-0.03em] mb-8 md:mb-12 text-[#110e0c]">
          <span className="text-[0.7em]"><span className="text-[1.25em]">V</span>ERIFIED</span> <span className="text-[#ff8a3d]"><span className="text-[1.25em]">E</span>XPERTISE.</span>
        </h2>
      </div>

      {/* Ticker Tape Menu */}
      <div className="relative z-[100] w-full pb-4 pt-2">
        {/* No backdrop-filter here: it would be recomputed every frame under the moving marquee */}
        <div className="group/ticker relative w-full border-y border-[#110e0c]/5 bg-[#f2ece1]/80 shadow-[0_4px_30px_rgba(0,0,0,0.02)] overflow-hidden">
          {/* Edge Fade Masks */}
          <div className="absolute inset-y-0 left-0 w-24 md:w-32 bg-gradient-to-r from-[#f2ece1] via-[#f2ece1]/50 to-transparent z-20 pointer-events-none"></div>
          <div className="absolute inset-y-0 right-0 w-24 md:w-32 bg-gradient-to-l from-[#f2ece1] via-[#f2ece1]/50 to-transparent z-20 pointer-events-none"></div>

          <div
            className="flex w-max py-5 md:py-6 pr-16 gap-12 md:gap-16 items-center animate-marquee group-hover/ticker:[animation-play-state:paused] will-change-transform"
            style={{
              animationDuration: "40s",
              animationPlayState: inView ? undefined : "paused",
            }}
          >
            {/* Duplicated credentials arrays for seamless CSS loop */}
            {[...CREDENTIALS, ...CREDENTIALS].map((cred, idx) => (
              <TickerItem
                key={`${cred.id}-${idx}`}
                cred={cred}
                isActive={activeId === cred.id}
                onSelect={select}
                onHover={hover}
                onLeave={cancelHover}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Content Area — every panel stays mounted (images already decoded); switching is a pure opacity crossfade */}
      <div className="mx-auto max-w-[1600px] w-full px-6 md:px-12 relative z-10 pt-12 md:pt-16 min-h-[1000px] lg:min-h-[750px]">
        <div className="grid">
          {CREDENTIALS.map(cred => (
            <CredentialPanel key={cred.id} cred={cred} isActive={activeId === cred.id} />
          ))}
        </div>
      </div>
    </section>
  );
}

export { CREDENTIALS, type Credential } from "@/lib/portfolio";
