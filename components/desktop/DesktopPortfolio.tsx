"use client";
import { identity, biography, projects, timeline, buildPillars, capabilities } from "@/lib/portfolio";

import React, { useEffect, useState, useRef } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import {
  ArrowDown,
  ArrowUpRight,
  Sparkles,
  Mail,
  Loader2,
  CheckCircle2,
  Link2,
  Download,
  Menu,
  X,
} from "lucide-react";
import { ScrollProgressBar } from "@/components/ScrollProgressBar";
import { DeferredSection } from "@/components/DeferredSection";
import { ScrollReveal } from "@/components/ScrollReveal";
import { StatsMarquee } from "@/components/StatsMarquee";
import { Credentials } from "@/components/Credentials";
import { About } from "@/components/About";
import { Expertise } from "@/components/Expertise";
import { TypewriterTitle } from "@/components/TypewriterTitle";
import { markPortfolioMounted } from "@/lib/intro";
import { scrollFallback } from "@/lib/scrollFallback";
import { useReveal } from "@/lib/useReveal";
import { useSectionActivity } from "@/lib/useSectionActivity";
import { whenQuiet } from "@/lib/whenQuiet";
import { SmoothScroll } from "@/components/SmoothScroll";
import { openHireMe } from "@/lib/hireMe";
import { MagneticNavGroup } from "@/components/ui/MagneticNavItem";
import { AnimatedHeroHeading } from "@/components/ui/AnimatedHeroHeading";
import { ElasticHeroTitle } from "@/components/ui/ElasticHeroTitle";
import { WordReveal } from "@/components/ui/WordReveal";
import { Magnetic } from "@/components/ui/Magnetic";
import { GlowButton } from "@/components/ui/glow";
import { TimePill } from "@/components/TimePill";
import { StatsCard } from "@/components/StatsCard";
import { BottomTicker } from "@/components/BottomTicker";
import GithubContributions from "@/components/GithubContributions";
import { sendContactInquiry } from "@/lib/contact";

// The Hire Me modal pulls in a WebGL "genie" effect and html-to-image; it's
// closed on load, so ship it as a separate chunk instead of the initial bundle.
const HireMeModal = dynamic(
  () => import("@/components/HireMeModal").then((m) => m.HireMeModal),
  { ssr: false }
);

const ProjectWheel3D = dynamic(
  () => import("@/components/ui/ProjectWheel3D").then((m) => m.ProjectWheel3D),
  { ssr: false }
);
const DinoRunner = dynamic(
  () => import("@/components/DinoRunner").then((m) => m.DinoRunner),
  { ssr: false }
);

const Github = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

const Linkedin = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

// ─── Types ────────────────────────────────────────────────────────────────────

type TimelineNode = {
  year: string;
  role: string;
  desc: string;
  side: string;
  logoSrc?: string;
  logoClass?: string;
};

// ─── JourneyTimeline ──────────────────────────────────────────────────────────
// The center line draws itself in as you scroll through the section,
// and each node's dot pops in with a spring when it enters the viewport.

function JourneyTimeline({ timeline }: { timeline: TimelineNode[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  // From when the timeline's top is 80% down the window to when its bottom is at 70%.
  useEffect(() => scrollFallback(() => {
    if (!ref.current || !lineRef.current) return;
    const { top, height } = ref.current.getBoundingClientRect(), view = window.innerHeight;
    const progress = (view * 0.8 - top) / (height + view * 0.1);
    lineRef.current.style.transform = `scaleY(${Math.min(1, Math.max(0, progress))})`;
  }), []);

  return (
    <div ref={ref} className="journey relative">
      {/* Background track line (dimmed) */}
      <div className="absolute left-0 top-0 h-full w-[2px] md:w-[3px] -translate-x-1/2 bg-gold/10 md:left-1/2" />
      
      {/* Glowing progress line */}
      <div
        ref={lineRef}
        className="journey-line absolute left-0 top-0 h-full w-[2px] md:w-[3px] -translate-x-1/2 bg-gradient-to-b from-gold via-gold to-transparent md:left-1/2 shadow-[0_0_15px_rgba(var(--gold-rgb),0.9)]"
      />

      {timeline.map((node) => (
        <ScrollReveal
          key={node.year}
          className={`relative mb-20 grid grid-cols-12 items-start gap-6 ${
            node.side === "right" ? "md:flex-row-reverse" : ""
          }`}
        >
          {/* Left Column (Content for left side, empty for right) */}
          <div
            className={`col-span-12 pl-8 md:col-span-5 md:pl-0 ${
              node.side === "left" ? "md:text-right" : "md:hidden"
            }`}
          >
            <div className={`flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6 ${node.side === "left" ? "md:justify-end" : ""}`}>
              {node.side === "left" && node.logoSrc && (
                <div className="group/logo flex h-16 sm:h-20 px-6 sm:px-8 items-center justify-center rounded-[20px] bg-white shadow-[0_15px_40px_rgba(0,0,0,0.15)] dark:shadow-[0_15px_40px_rgba(0,0,0,0.2)] light:shadow-[0_15px_40px_rgba(0,0,0,0.05)] transition-all duration-500 hover:-translate-y-2 hover:scale-105 hover:shadow-[0_0_50px_rgba(var(--gold-rgb),0.25)] overflow-hidden border border-black/5 dark:border-white/10 shrink-0">
                  <Image src={node.logoSrc} alt={node.role} width={200} height={80} className={`object-contain h-10 sm:h-12 w-auto ${node.logoClass || ""}`} />
                </div>
              )}
              <div className="font-display text-5xl font-semibold tracking-tight md:text-7xl">
                {node.year}
              </div>
            </div>
            <div className="mt-4 uppercase font-syne text-xl text-[#dfd3c0] md:text-2xl dark:text-[#dfd3c0] light:text-[#3a352f] font-extrabold">
              {node.role.split(" ").map((w, i, arr) => {
                const cleanWord = w.replace(/[^a-zA-Z0-9&]/g, "").toUpperCase();
                const isGold = ["INTERNSHIP", "DATA", "SCIENTIST", "LLM", "VISION", "MISSION"].includes(cleanWord);
                return (
                  <React.Fragment key={i}>
                    <span className={`inline-block ${isGold ? "text-gold-ink" : ""}`}>
                      <span className="text-[1.25em] leading-none">{w.charAt(0)}</span>
                      <span>{w.slice(1)}</span>
                    </span>
                    {i < arr.length - 1 && " "}
                  </React.Fragment>
                );
              })}
            </div>
            <p className="mt-4 text-xl md:text-2xl text-[#101418] font-syne leading-relaxed">
              {node.desc}
            </p>
          </div>

          {/* Center Dot — springs in on first view */}
          <div className="absolute left-0 top-2 flex h-4 w-4 -translate-x-1/2 items-center justify-center md:left-1/2">
            <div className="journey-dot relative flex h-full w-full items-center justify-center">
              <div className="h-3 w-3 rounded-full bg-gold shadow-[0_0_18px_rgba(var(--gold-rgb),0.7)] animate-pulse"></div>
              <div className="absolute h-6 w-6 rounded-full border border-gold-lo/70 dark:border-gold-lo/70 light:border-black/10"></div>
            </div>
          </div>

          {/* Right Column (Content for right side, empty for left) */}
          <div
            className={`col-span-12 pl-8 md:col-span-5 md:col-start-8 md:pl-0 ${
              node.side === "right" ? "block" : "hidden md:block opacity-0"
            }`}
          >
            {node.side === "right" && (
              <>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6">
                  <div className="font-display text-5xl font-semibold tracking-tight md:text-7xl">
                    {node.year}
                  </div>
                  {node.logoSrc && (
                    <div className="group/logo flex h-16 sm:h-20 px-6 sm:px-8 items-center justify-center rounded-[20px] bg-white shadow-[0_15px_40px_rgba(0,0,0,0.15)] dark:shadow-[0_15px_40px_rgba(0,0,0,0.2)] light:shadow-[0_15px_40px_rgba(0,0,0,0.05)] transition-all duration-500 hover:-translate-y-2 hover:scale-105 hover:shadow-[0_0_50px_rgba(var(--gold-rgb),0.25)] overflow-hidden border border-black/5 dark:border-white/10 shrink-0">
                      <Image src={node.logoSrc} alt={node.role} width={200} height={80} className={`object-contain h-10 sm:h-12 w-auto ${node.logoClass || ""}`} />
                    </div>
                  )}
                </div>
                <div className="mt-4 uppercase font-syne text-xl text-[#dfd3c0] md:text-2xl dark:text-[#dfd3c0] light:text-[#3a352f] font-extrabold">
                  {node.role.split(" ").map((w, i, arr) => {
                    const cleanWord = w.replace(/[^a-zA-Z0-9&]/g, "").toUpperCase();
                    const isGold = ["INTERNSHIP", "DATA", "SCIENTIST", "LLM", "VISION", "MISSION"].includes(cleanWord);
                    return (
                      <React.Fragment key={i}>
                        <span className={`inline-block ${isGold ? "text-gold-ink" : ""}`}>
                          <span className="text-[1.25em] leading-none">{w.charAt(0)}</span>
                          <span>{w.slice(1)}</span>
                        </span>
                        {i < arr.length - 1 && " "}
                      </React.Fragment>
                    );
                  })}
                </div>
                <p className="mt-4 text-xl md:text-2xl text-[#101418] font-syne leading-relaxed">
                  {node.desc}
                </p>
              </>
            )}
          </div>
        </ScrollReveal>
      ))}
    </div>
  );
}

const pool = (shape: string, rgb: string, alpha: number) =>
  `radial-gradient(${shape}, ${[0.95, 0.85, 0.45, 0.1, 0]
    .map((k, i) => `rgba(${rgb}, ${(k * alpha).toFixed(4)}) ${i * 25}%`)
    .join(", ")})`;
const HERO_POOLS = [
  pool("400px circle at calc(8% + 200px) calc(18% + 200px)", "168, 117, 48", 0.08),
  pool("500px circle at calc(95% - 250px) calc(35% + 250px)", "208, 157, 75", 0.06),
  pool("45% 340px at 50% calc(110% - 175px)", "168, 117, 48", 0.08),
].join(", ");

export default function DesktopPortfolio() {
  const [mounted, setMounted] = useState(false);
  const [hoveredPillar, setHoveredPillar] = useState<number | null>(null);
  const [formState, setFormState] = useState<"idle" | "loading" | "success">("idle");
  const [activeSection, setActiveSection] = useState<string>("hero");
  const [menuOpen, setMenuOpen] = useState(false);
  const [hireMeLoaded, setHireMeLoaded] = useState(false);
  // Load and mount the Hire Me panel (closed) once the intro is done and the
  // browser is idle, so the first click opens it at once with its warp,
  // instead of downloading and building it then.
  useEffect(() => whenQuiet(() => setHireMeLoaded(true)), []);
  useSectionActivity();

  // Compact-nav menu: Escape and taps outside the nav close it
  const navRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menuOpen]);

  // Form Fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    setMounted(true);
    markPortfolioMounted();

    // Scroll spy logic to highlight active link using IntersectionObserver
    const sections = ["hero", "projects", "about", "stack", "journey", "contact"];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: "-40% 0px -60% 0px", threshold: 0 }
    );

    sections.forEach((section) => {
      const el = document.getElementById(section);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);



  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    if (formState === "loading") return;

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      alert("Please enter a valid email address.");
      return;
    }
    
    setFormState("loading");
    
    try {
      await sendContactInquiry({ name, email, message });
      setFormState("success");
      setName("");
      setEmail("");
      setMessage("");

      // Reset button state after 3 seconds
      setTimeout(() => {
        setFormState("idle");
      }, 3000);
    } catch (error) {
      console.error("Submission failed:", error);
      setFormState("idle");
      alert(error instanceof Error ? error.message : "Unable to send. Please try again or email directly.");
    }
  };

  

  

  

  

  const navItems = [
    { id: "projects", label: "Work" },
    { id: "about", label: "About" },
    { id: "stack", label: "Stack" },
    { id: "journey", label: "Journey" },
    { id: "contact", label: "Contact" },
  ];

  return (
    <main className="relative min-h-screen w-full marble-page overflow-x-clip bg-[var(--bg-base)] transition-colors duration-700 ease-in-out">
      <SmoothScroll />
      <ScrollProgressBar />

      {/* Floating quick-access dock — GitHub / LinkedIn / Gmail / Instagram, always on screen */}
      <style dangerouslySetInnerHTML={{ __html: `
        .glass-icon-btn, .glass-pill-btn, .glass-corner-btn {
          /* Pure black body, gold icons and letters */
          color: #d09d4b;
          background: #000000;
          border: 1px solid rgba(var(--gold-rgb), 0.28);
          /* Soft, light-intensity gold halo (static — no repaint cost) */
          box-shadow:
            0 8px 24px -4px rgba(0, 0, 0, 0.35),
            0 0 10px rgba(var(--gold-rgb), 0.28),
            0 0 22px rgba(var(--gold-rgb), 0.16);
          text-shadow: 0 0 8px rgba(var(--gold-rgb), 0.55);
          transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s cubic-bezier(0.16, 1, 0.3, 1), color 0.2s, text-shadow 0.2s, background 0.25s, border-color 0.25s;
          cursor: pointer;
        }
        .glass-icon-btn { margin-bottom: 0px; }
        .glass-pill-btn { margin-bottom: 0px; }
        .glass-corner-btn { border-left: 1px solid rgba(255, 255, 255, 0.1); }
        
        .glass-icon-btn svg, .glass-pill-btn svg, .glass-corner-btn svg {
          filter: drop-shadow(0 0 5px rgba(var(--gold-rgb), 0.55));
          transition: filter 0.25s, color 0.25s;
        }
        .glass-icon-btn:hover, .glass-pill-btn:hover, .glass-corner-btn:hover {
          color: #ffffff;
          background: #000000;
          border-color: rgba(var(--gold-rgb), 0.45);
          box-shadow:
            0 12px 28px -4px rgba(var(--gold-rgb), 0.25),
            0 0 25px rgba(var(--gold-rgb), 0.35);
          text-shadow: 0 0 12px rgba(255, 255, 255, 1), 0 0 24px rgba(var(--gold-rgb), 0.6);
        }
        .glass-icon-btn:hover svg, .glass-pill-btn:hover svg, .glass-corner-btn:hover svg {
          filter: drop-shadow(0 0 10px rgba(var(--gold-rgb), 0.8));
        }
        .glass-icon-btn:active, .glass-pill-btn:active, .glass-corner-btn:active {
          transform: scale(0.95);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
        }
        /* Resume corner button: hover inverts the colours, so the black body
           turns gold and the gold text and icon turn black. */
        .glass-corner-btn:hover {
          color: #000000;
          background: #d09d4b;
          border-color: #d09d4b;
          text-shadow: none;
          box-shadow:
            0 12px 28px -4px rgba(var(--gold-rgb), 0.35),
            0 0 22px rgba(var(--gold-rgb), 0.4);
        }
        .glass-corner-btn:hover svg { filter: none; }
        /* Hire Me and the social dock: on hover the black button turns into the
           white frosted glass of the project cards' GitHub button, with the
           letters and icons glowing gold. Everything white lives on one layer
           (::after) that only fades its opacity, which the GPU does without
           repainting; the big glows are never animated, so hovering stays smooth.
           No solid edge underneath: on a small circle it read as a second button. */
        /* At rest: black glass with a gold glow.
           A charcoal-to-black body, a light top edge, inner shading and a thin
           black base that reads as the button's own thickness. */
        .glass-hover-white {
          isolation: isolate;
          color: #d09d4b;
          background: linear-gradient(180deg, #2a2a2a 0%, #0f0f0f 100%);
          border: 1px solid rgba(0, 0, 0, 0.8);
          border-top: 1px solid rgba(255, 255, 255, 0.25);
          box-shadow:
            inset 0 1px 1px rgba(255, 255, 255, 0.25),
            inset 0 -2px 6px rgba(0, 0, 0, 0.8),
            0 3px 0 #0a0a0a,
            0 12px 18px -4px rgba(0, 0, 0, 0.5),
            0 0 15px rgba(var(--gold-rgb), 0.36),
            0 0 30px rgba(var(--gold-rgb), 0.18);
          text-shadow: 0 0 6px rgba(var(--gold-rgb), 0.9);
          transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), color 0.2s;
        }
        /* The reflection across the top half of the glass. */
        .glass-hover-white::before {
          content: "";
          position: absolute;
          top: 1px; left: 10%; right: 10%; height: 42%;
          z-index: 1;
          border-radius: 999px 999px 0 0;
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0) 100%);
          pointer-events: none;
        }
        .glass-hover-white svg { transition: none; }
        .glass-hover-white::after {
          content: "";
          position: absolute;
          inset: -1px;
          z-index: 0;
          border-radius: inherit;
          background:
            linear-gradient(180deg, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0) 42%),
            linear-gradient(180deg, #ffffff 0%, #ececec 100%);
          border: 1px solid rgba(0,0,0,0.08);
          box-shadow:
            inset 0 1px 1px rgba(255,255,255,1),
            inset 0 -3px 6px rgba(0,0,0,0.14),
            0 8px 18px -4px rgba(0,0,0,0.25),
            0 0 22px rgba(255,255,255,1),
            0 0 44px rgba(255,255,255,0.75);
          opacity: 0;
          transition: opacity 0.22s cubic-bezier(0.4, 0, 0.2, 1);
          will-change: opacity;
          pointer-events: none;
        }
        .glass-hover-white:hover::after { opacity: 1; }
        .glass-hover-white:hover {
          color: var(--gold-ink);
          border-color: rgba(0, 0, 0, 0.08);
          box-shadow:
            0 8px 24px -4px rgba(0, 0, 0, 0.35),
            0 0 10px rgba(var(--gold-rgb), 0.56),
            0 0 22px rgba(var(--gold-rgb), 0.32),
            0 0 44px rgba(var(--gold-rgb), 0.28);
          text-shadow: 0 0 6px rgba(var(--gold-rgb),1), 0 0 14px rgba(var(--gold-rgb),1), 0 0 28px rgba(var(--gold-rgb),0.7);
        }
        .glass-hover-white:hover svg {
          filter: drop-shadow(0 0 4px rgba(var(--gold-rgb),1)) drop-shadow(0 0 9px rgba(var(--gold-rgb),1)) drop-shadow(0 0 18px rgba(var(--gold-rgb),0.7));
        }
        /* Hire Me at rest: a solid piece of the throne's brushed gold, engraved
           with dark lettering. Hovering fades in the same white glass. */
        .glass-pill-btn.glass-hover-white:not(:hover) {
          color: var(--ink);
          background:
            linear-gradient(180deg, rgba(255, 246, 214, 0.6) 0%, rgba(255, 246, 214, 0) 45%, rgba(109, 69, 19, 0.3) 100%),
            url("/textures/gold.webp") center / 320px 320px;
          border-color: rgba(109, 69, 19, 0.55);
          border-top-color: rgba(255, 240, 200, 0.9);
          text-shadow: 0 1px 0 rgba(255, 240, 200, 0.55);
          box-shadow:
            inset 0 1px 1px rgba(255, 246, 214, 0.9),
            inset 0 -2px 5px rgba(109, 69, 19, 0.45),
            0 12px 20px -6px rgba(43, 48, 54, 0.45),
            0 0 18px rgba(243, 205, 117, 0.7),
            0 0 36px rgba(243, 205, 117, 0.4);
        }
        /* Social dock only (Hire Me keeps the rules above): on hover, a
           softer gold and a much stronger white glow. */
        .glass-icon-btn.glass-hover-white::after {
          box-shadow:
            inset 0 1px 1px rgba(255,255,255,1),
            inset 0 -3px 6px rgba(0,0,0,0.14),
            0 8px 18px -4px rgba(0,0,0,0.25),
            0 0 16px 2px rgba(255,255,255,1),
            0 0 36px 6px rgba(255,255,255,1),
            0 0 70px 10px rgba(255,255,255,0.8);
        }
        .glass-icon-btn.glass-hover-white:hover {
          box-shadow:
            0 8px 24px -4px rgba(0, 0, 0, 0.3),
            0 0 10px rgba(var(--gold-rgb), 0.14);
          text-shadow: 0 0 5px rgba(var(--gold-rgb),0.5);
        }
        /* On hover each icon takes its own brand colour (set per button as
           --brand); Instagram's icon fills with its brand gradient. */
        .glass-icon-btn.glass-hover-white:hover {
          color: var(--brand, #a87530);
          text-shadow: none;
        }
        .glass-icon-btn.glass-hover-white:hover svg {
          filter: drop-shadow(0 0 3px color-mix(in srgb, var(--brand, #a87530) 45%, transparent));
        }
        .glass-icon-btn.glass-hover-white:hover .ig-icon { stroke: url(#ig-brand); }
        .glass-icon-btn.glass-hover-white:hover .ig-icon circle[stroke="none"] { fill: url(#ig-brand); }
        .glass-icon-btn.glass-hover-white:hover .gmail-icon path { fill: var(--c); }
        .glass-hover-white:active {
          transform: translateY(2px) scale(0.97);
          box-shadow:
            0 4px 12px -4px rgba(0, 0, 0, 0.35),
            0 0 10px rgba(var(--gold-rgb), 0.28);
        }
      `}} />
      {/* Desktop only (≥ 1024px). Below that, the same links live in the
          compact-nav menu and the Contact section; a floating row of 56px
          buttons covered the bottom of every phone and tablet screen. */}
      <div className="fixed right-5 top-1/2 z-[90] hidden -translate-y-1/2 flex-col gap-3 lg:flex">
        {[
          {
            label: "Github",
            brand: "#181717",
            href: identity.github,
            icon: (
              <svg className="h-[24px] w-[24px]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.6.113.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
              </svg>
            ),
          },
          {
            label: "LinkedIn",
            brand: "#0a66c2",
            href: identity.linkedin,
            icon: (
              <svg className="h-[24px] w-[24px]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
              </svg>
            ),
          },
          {
            label: "Gmail",
            brand: "#ea4335",
            href: `mailto:${identity.email}`,
            icon: (
              <svg className="gmail-icon h-[21px] w-[28px]" viewBox="52 42 88 66" fill="currentColor">
                {/* Gmail "M": gold at rest, its four brand colours on hover */}
                <path style={{ "--c": "#4285f4" } as React.CSSProperties} d="M58 108h14V74L52 59v43c0 3.32 2.69 6 6 6" />
                <path style={{ "--c": "#34a853" } as React.CSSProperties} d="M120 108h14c3.32 0 6-2.69 6-6V59l-20 15" />
                <path style={{ "--c": "#fbbc04" } as React.CSSProperties} d="M120 48v26l20-15v-8c0-7.42-8.47-11.65-14.4-7.2" />
                <path style={{ "--c": "#ea4335" } as React.CSSProperties} d="M72 74V48l24 18 24-18v26L96 92" />
                <path style={{ "--c": "#c5221f" } as React.CSSProperties} d="M52 51v8l20 15V48l-5.6-4.2c-5.94-4.45-14.4-.22-14.4 7.2" />
              </svg>
            ),
          },
          {
            label: "Instagram",
            brand: "#e4405f",
            href: identity.instagram,
            icon: (
              <svg className="ig-icon h-[28px] w-[28px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <defs>
                  {/* Instagram's brand gradient, shown on hover. In user space so the
                      frame, lens and dot share one gradient. */}
                  <radialGradient id="ig-brand" gradientUnits="userSpaceOnUse" cx="7.2" cy="25.7" r="36">
                    <stop offset="0%" stopColor="#fdf497" />
                    <stop offset="5%" stopColor="#fdf497" />
                    <stop offset="45%" stopColor="#fd5949" />
                    <stop offset="60%" stopColor="#d6249f" />
                    <stop offset="90%" stopColor="#285aeb" />
                  </radialGradient>
                </defs>
                {/* Bold strokes: the standard glyph's hairline frame vanished in the button */}
                <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
                <circle cx="12" cy="12" r="4.3" />
                <circle cx="17.6" cy="6.4" r="1.6" fill="currentColor" stroke="none" />
              </svg>
            ),
          },
        ].map((item) => (
          <Magnetic key={item.label} strength={0.35}>
            <a
              href={item.href}
              target={item.href.startsWith("mailto:") ? undefined : "_blank"}
              rel="noopener noreferrer"
              aria-label={item.label}
              style={{ "--brand": item.brand } as React.CSSProperties}
              className="glass-icon-btn glass-hover-white group relative z-10 flex h-14 w-14 items-center justify-center rounded-full"
            >
              <span className="relative z-10 scale-110">{item.icon}</span>
              {/* Hover label — brushed gold with dark text */}
              <span className="pointer-events-none absolute right-full top-1/2 z-20 mr-4 hidden -translate-y-1/2 translate-x-1 whitespace-nowrap rounded-full gold-metal border border-gold-lo px-4 py-2.5 font-researcher text-[11px] font-black uppercase tracking-[0.3em] text-ink opacity-0 shadow-[0_8px_24px_rgba(var(--gold-rgb),0.35)] transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 md:block">
                {item.label}
              </span>
            </a>
          </Magnetic>
        ))}
      </div>

      {/* Floating Header Navbar
          Centred by layout, not transforms: a full-width fixed rail with 16px
          gutters centres the pill with flexbox. (Previously the pill combined
          left: calc(50% + 16px) with two separate -50% shifts — Tailwind v4's
          `translate` utility plus an inline transform — so it sat a full pill
          width left of centre and ran off-screen below ~1536px.)
          < 1024px: compact bar (logo, wordmark, menu) for phones and tablets.
          ≥ 1024px: full pill. Its max width leaves the same clearance on both
          sides for the fixed Hire Me button: 358px = 2 × (20px offset + 159px
          button + 16px gap) − the rail's 32px padding. */}
      <nav
        ref={navRef}
        aria-label="Primary"
        className="pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-50 flex justify-center px-4 transition-[opacity,transform] duration-700"
        style={{
          opacity: mounted ? 1 : 0,
          transform: mounted ? "translateY(0)" : "translateY(-40px)",
        }}
      >
        <div className="pointer-events-auto w-full max-w-[560px] lg:max-w-[min(760px,calc(100%-358px))]">
          <div className="flex items-center justify-between gap-3 rounded-full border border-[var(--nav-border)] bg-[#f8f6f1]/95 px-4 py-1.5 shadow-[var(--nav-shadow)] sm:px-5 lg:px-6 lg:py-2.5">
            <a href="#hero" className="flex min-h-11 items-center gap-2 text-sm font-medium tracking-tight lg:min-h-0">
              <span className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[var(--nav-border)] shadow-[0_0_15px_rgba(var(--gold-rgb),0.2)] lg:h-10 lg:w-10">
                <Image
                  src={identity.logo}
                  alt="PB Logo"
                  fill
                  sizes="40px"
                  className="object-cover"
                />
              </span>
              <span className="text-[var(--fg-body)] font-researcher font-bold tracking-[0.2em] text-[11px] whitespace-nowrap">
                {identity.name.toUpperCase()}
              </span>
            </a>

            {/* Section links — desktop pill only (≥ 1024px) */}
            <MagneticNavGroup items={navItems} activeSection={activeSection} />

            <div className="flex items-center gap-2">
              {/* IST Time Pill — only where the pill has room for it (≥ 1280px) */}
              <TimePill />

              {/* Compact-nav menu toggle (phones + tablets) — 44px touch target */}
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                aria-expanded={menuOpen}
                aria-controls="site-menu"
                className="-mr-1.5 flex h-11 w-11 items-center justify-center rounded-full text-[var(--fg-body)] transition-colors hover:text-[var(--amber)] lg:hidden"
              >
                {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Compact-nav dropdown — same width as the pill, never taller than
              the visible viewport (scrolls inside on short landscape screens),
              and removed from focus/screen readers while closed. */}
          <div
            id="site-menu"
            className={`mt-2 overflow-y-auto overscroll-contain rounded-3xl border bg-[var(--dropdown-bg)] backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.15)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:hidden ${
              menuOpen
                ? "visible max-h-[min(24rem,calc(100svh-6.5rem))] border-[var(--border-subtle)] opacity-100"
                : "invisible max-h-0 border-transparent opacity-0"
            }`}
          >
            <div className="flex flex-col p-3">
              {navItems.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => setMenuOpen(false)}
                  className={`font-syne rounded-2xl px-4 py-3 text-[15px] font-semibold transition-colors ${
                    activeSection === item.id
                      ? "bg-[var(--dropdown-active-bg)] text-[var(--amber)]"
                      : "text-[var(--fg-body)]/70 active:bg-[var(--fg-body)]/5"
                  }`}
                >
                  {item.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setHireMeLoaded(true);
                  openHireMe();
                }}
                className="font-syne mt-1 flex items-center justify-between rounded-2xl bg-[var(--amber)]/15 border border-[var(--amber)]/40 px-4 py-3 text-[15px] font-bold text-[var(--amber)] transition-colors"
              >
                <span>HIRE ME</span>
                <Sparkles className="h-4 w-4 text-[var(--amber)]" />
              </button>
              <a
                href={identity.resume}
                download="Prajit_Balaji_Resume.pdf"
                onClick={() => setMenuOpen(false)}
                className="font-syne mt-1 flex items-center gap-2 rounded-2xl border-t border-[var(--border-subtle)] px-4 py-3 text-[15px] font-semibold text-[var(--fg-body)]"
              >
                <Download className="h-4 w-4 text-[var(--amber)]" />
                My Resume
              </a>
            </div>
          </div>
        </div>
      </nav>

      {/* Top-Right Fixed HIRE ME Button (Aligned horizontally with navbar, vertically above side social dock) */}
      <div
        className="fixed top-4 right-5 z-50 hidden lg:block transition-all duration-700"
        style={{
          opacity: mounted ? 1 : 0,
          transform: mounted ? "translateY(0)" : "translateY(-40px)",
        }}
      >
        <Magnetic strength={0.35}>
          <div className="group relative">
            <button
              type="button"
              onClick={() => { setHireMeLoaded(true); openHireMe(); }}
              className="glass-pill-btn glass-hover-white relative z-10 flex h-[48px] items-center gap-2.5 rounded-full px-6"
              aria-label="Hire Me"
            >
              {/* Pulsing indicator dot */}
              <span className="relative z-10 flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-current" />
              </span>

              {/* Text */}
              <span className="relative z-10 font-researcher text-[11px] font-black uppercase tracking-[0.25em] transition-colors duration-300 whitespace-nowrap">
                HIRE ME
              </span>
            </button>
          </div>
        </Magnetic>
      </div>

      {/* Hire Me Premium Modal */}
      {hireMeLoaded && <HireMeModal />}

      {/* Hero Section */}
      <section id="hero" className="relative min-h-screen w-full overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_50%,rgba(40,18,8,0.9),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_70%_50%,rgba(40,18,8,0.9),transparent_60%)] light:bg-[radial-gradient(ellipse_at_70%_50%,rgba(var(--marble-rgb),0.4),transparent_60%)]"></div>
          {/* Three soft colour pools. Plain gradients shaped like the blurred
              circles they replace: big blur filters stalled the GPU on load. */}
          <div className="absolute inset-0" style={{ background: HERO_POOLS }}></div>
          <div className="absolute inset-x-0 bottom-0 h-[40vh] bg-gradient-to-t from-[#14181c]/80 via-[#0d1319]/40 to-transparent dark:from-[#14181c]/80 dark:via-[#0d1319]/40 light:from-[#f7f5f0] light:to-transparent"></div>
        </div>

        {/* Sunlight falling across the marble, as in the throne room */}
        <div aria-hidden className="hero-sunlight pointer-events-none absolute inset-0" />
        <div aria-hidden className="vignette" />

        {/* Ambient pixel-art infinite runner Easter egg */}
        <DinoRunner />

        {/* Hero layout: flex column filling full viewport height */}
        {/* Phones (< 768px): a composed poster — single-line eyebrow, two-line
            name, role, stats — with the bottom 180px reserved for the dino
            strip. md+ keeps the original desktop composition. */}
        <div className="relative z-10 flex min-h-[100svh] flex-col justify-between pt-24 pb-[180px] md:pt-32 md:pb-10">

          {/* Top metadata row — constrained to 1600px */}
          <ScrollReveal
            className="mx-auto w-full max-w-[1600px] px-6 md:mt-12 md:px-12 flex items-center justify-center md:justify-between whitespace-nowrap text-[9.5px] tracking-[0.12em] min-[400px]:tracking-[0.18em] uppercase md:tracking-[0.3em] text-ink font-researcher font-bold"
          >
            <div className="flex items-center gap-3">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-gold"></span>
              </span>
              <span>Available for projects · 2026</span>
            </div>
            <div className="hidden md:block">Portfolio · v0.26</div>
          </ScrollReveal>

          {/* ── MASSIVE HERO TITLE — full viewport width, no container constraint ── */}
          {/* Circular badge floats at left; title is full-width centred */}
          <div className="relative flex flex-1 flex-col justify-center items-center text-center w-full">
            <ScrollReveal>
              {/* Shrinks, drifts down and fades as you scroll away */}
              <div className="hero-exit">
                <Magnetic strength={0.08}>
                  <ElasticHeroTitle
                    className="font-montserrat whitespace-nowrap font-black text-marble dark:text-marble light:text-ink text-glow [--hero-name:clamp(3.5rem,20vw,7.5rem)] md:[--hero-name:clamp(2rem,10.5vw,15rem)]"
                    style={{
                      fontSize: "var(--hero-name)",
                      lineHeight: "0.85",
                      letterSpacing: "-0.06em",
                      position: "relative",
                    }}
                  />
                </Magnetic>
              </div>
            </ScrollReveal>

            {/* Sub-info row — centered directly underneath */}
            <div className="mt-7 flex flex-col items-center justify-center gap-5 px-6 md:mt-12 md:gap-6 md:px-12 w-full max-w-[1600px]">
              <ScrollReveal
                className="relative w-full flex justify-center"
              >
                <p className="font-display text-2xl leading-tight tracking-tight md:text-4xl text-marble dark:text-marble light:text-ink text-center">
                  {identity.title}
                  <br />
                  <TypewriterTitle />
                  <br />
                  <span className="font-syne text-[#565a5f] text-base md:text-steel md:text-2xl mt-2 md:mt-3 inline-block">{identity.intro}</span>
                </p>
              </ScrollReveal>

              <ScrollReveal
                className="hidden md:block text-[9.5px] uppercase tracking-[0.25em] text-ink font-researcher font-bold text-center mt-4"
              >
                <div>Based in the <span className="text-gold-ink font-bold">cloud</span></div>
                <div className="mt-1">Building the <span className="text-gold-ink font-bold">next decade</span></div>
              </ScrollReveal>

              {/* Stats card + resume */}
              <ScrollReveal className="mt-1 md:mt-8 flex justify-center w-full">
                <StatsCard />
              </ScrollReveal>
            </div>
          </div>

          {/* Bottom row — constrained to 1600px */}
          <ScrollReveal
            className="mx-auto w-full max-w-[1600px] px-6 md:px-12 hidden md:flex items-center justify-between text-[9px] uppercase tracking-[0.3em] text-ink font-researcher font-bold"
          >
            <span className="flex items-center gap-2">Scroll to explore</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-ink-line/80 dark:border-ink-line/80 light:border-black/10">
              <ArrowDown className="h-3 w-3 text-gold-ink animate-bounce" />
            </div>
            <span className="hidden md:inline">© 2026</span>
          </ScrollReveal>
        </div>
      </section>

      {/* ── Bottom Ticker ──
          Desktop (≥ 1024px): fixed to the viewport bottom, as before, padded
          for the safe-area inset. Phones/tablets: an ordinary band after the
          hero, so it no longer covers the bottom 36px of every screen. */}
      <div className="relative z-[60] w-full lg:fixed lg:bottom-0 lg:left-0 lg:bg-ink lg:pb-[env(safe-area-inset-bottom)]">
        <BottomTicker />
      </div>

      {/* Section 1: About */}
      <section id="about" className="relative mx-auto max-w-[1600px] px-0 py-0 overflow-hidden">

        {/* ── Main 2-col editorial grid ───────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-12 min-h-[100vh] relative z-10">

          {/* ── LEFT: Dominant Portrait ──────────────────────────────────── */}
          <ScrollReveal
            className="md:col-span-6 relative overflow-hidden flex items-end"
          >
            {/* Atmospheric name watermark */}
            <div className="absolute inset-0 flex flex-col items-center justify-center select-none pointer-events-none z-0 overflow-hidden">
              <span className="font-display font-black leading-[0.85] tracking-[-0.04em] text-ink-soft/[0.035] text-[clamp(5rem,14vw,16rem)]">
                PRAJIT
              </span>
              <span className="font-display font-black leading-[0.85] tracking-[-0.04em] text-ink-soft/[0.035] text-[clamp(5rem,14vw,16rem)]">
                BALAJI
              </span>
            </div>

            {/* Portrait — bleeds to full height, every edge fading into the marble */}
            <div className="relative z-10 w-full h-[70vh] md:h-[100vh] group">
              <Image
                // Cut out from its background ahead of time, so it needs no live blending.
                src="/portrait/portrait-cutout.webp"
                alt="Prajit Balaji"
                fill
                className="object-cover object-top"
                style={{
                  maskImage: "linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 9%, rgba(0,0,0,1) 60%, rgba(0,0,0,0) 100%), linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 24%, rgba(0,0,0,1) 70%, rgba(0,0,0,0) 100%)",
                  WebkitMaskImage: "linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 9%, rgba(0,0,0,1) 60%, rgba(0,0,0,0) 100%), linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 24%, rgba(0,0,0,1) 70%, rgba(0,0,0,0) 100%)",
                  maskComposite: "intersect",
                  WebkitMaskComposite: "source-in",
                }}
                sizes="(max-width: 768px) 100vw, 58vw"
              />
              {/* Warm ambient glow */}
              <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-gradient-to-t from-marble via-marble/30 to-transparent pointer-events-none" />
            </div>

            {/* Section tag — bottom-left corner */}
            <div className="absolute bottom-8 left-8 md:left-12 z-20 flex items-center gap-3 font-researcher text-[10px] uppercase tracking-[0.35em] text-ink-soft/40">
              <span>01</span>
              <span className="h-px w-8 bg-ink-soft/20" />
              <span className="text-gold-ink font-black tracking-[0.4em]">About</span>
            </div>
          </ScrollReveal>

          {/* ── RIGHT: Editorial intro panel ─────────────────────────────── */}
          <ScrollReveal
            stagger
            className="md:col-span-6 flex flex-col justify-center px-8 md:px-12 lg:px-14 py-20 md:py-24"
          >
            {/* Small eyebrow */}
            <p className="font-researcher text-[10px] uppercase tracking-[0.5em] text-gold-ink mb-6">
              Introduction
            </p>

            {/* Syed-style 3-line animated hero heading */}
            <AnimatedHeroHeading
              lines={[
                "I BUILD PRODUCTS,",
                "CRAFT EXPERIENCES,",
                "ENGINEER THE FUTURE.",
              ]}
              accentWords={["products", "experiences", "future"]}
              className="mb-10"
            />

            {/* Thin separator */}
            <div className="w-12 h-[2px] bg-gold/40 rounded-full mb-8" />

            {/* Biography block */}
            <div className="font-syne space-y-5 text-[16px] font-semibold leading-[24px] text-[#95979D]">
              <p>
                {biography[0][0]}{biography[0][1]}
                <span 
                  className="font-extrabold text-ink-soft text-[1.05em] tracking-tight"
                  style={{ fontFamily: "var(--next-font-syne), sans-serif" }}
                >
                  {biography[0][2]}</span>
                {biography[0][3]}{biography[0][4]}{biography[0][5]}<span className="text-gold-ink font-medium">{biography[0][6]}</span>{biography[0][7]}
                {biography[0][8]}{biography[0][9]}
                <span className="text-gold-ink font-medium">{biography[0][10]}</span>{biography[0][11]}</p>

              <p>
                {biography[1][0]}{biography[1][1]}
                <span className="text-gold-ink font-medium">{biography[1][2]}</span> {biography[1][3]}{biography[1][4]}
                <span className="text-gold-ink font-medium">{biography[1][5]}</span> {biography[1][6]}</p>

              <p>
                {biography[2][0]}{biography[2][1]}
                <span className="text-gold-ink font-medium">{biography[2][2]}</span>{biography[2][3]}</p>

              <p>
                {biography[3][0]}</p>
            </div>

            {/* CTA links */}
            <div className="mt-10 flex items-center gap-6">
              <Magnetic strength={0.2}>
                <div className="group relative block">
                  <a
                    href="#projects"
                    className="glass-pill-btn relative z-10 flex h-[48px] px-8 items-center justify-center gap-2 rounded-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  >
                    <span className="relative z-10 font-researcher text-[11px] font-black uppercase tracking-[0.25em] whitespace-nowrap">VIEW WORK</span>
                    <ArrowUpRight className="relative z-10 h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                </div>
              </Magnetic>
              <span className="h-px w-8 bg-ink-soft/15" />
              <a
                href="#contact"
                className="text-[13px] font-medium uppercase tracking-[0.3em] text-ink-soft/45 hover:text-ink-soft transition-colors duration-300"
              >
                Let's Talk
              </a>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Stats Marquee Strip */}
      <StatsMarquee />

      {/* Section 2: About */}
      <About />


      {/* Section 4: Expertise */}
      <Expertise />

      {/* Section 5: Projects */}
      <section id="projects" className="relative py-32 md:py-48">
        <div className="mx-auto max-w-[1920px] px-6 md:px-12">
          <div className="mb-8 flex items-center gap-4 text-[10px] uppercase tracking-[0.3em] text-steel/70 font-researcher">
            <span>05</span>
            <span className="h-px w-12 bg-gold-lo/60 dark:bg-gold-lo/60 light:bg-black/10"></span>
            <span className="text-gold-ink font-black text-[13px] md:text-[15px] tracking-[0.4em]">Projects</span>
          </div>

          <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
            <WordReveal
              text="Projects that"
              accentText="define me."
              className="font-display max-w-5xl text-[clamp(1.5rem,3.5vw,4rem)] font-black leading-[0.9] tracking-[-0.03em] text-marble dark:text-marble light:text-ink"
            />
            <div className="text-[11px] uppercase tracking-[0.25em] text-steel/70 font-researcher">
              {projects.length} works
            </div>
          </div>
        </div>

        <DeferredSection className="w-full mt-16 overflow-hidden min-h-[514px] md:min-h-[min(calc(26.04vw+280px),776px)]">
          <ProjectWheel3D
            items={projects.map(p => ({
              src: p.image,
              title: p.title,
              cat: p.cat,
              desc: p.desc,
              highlights: p.highlights,
              tags: p.tags,
              github: p.github,
              link: p.link,
              status: p.status,
              year: p.year
            }))}
          />
        </DeferredSection>
      </section>

      {/* Section 6: GitHub Graph */}
      <section id="github" className="relative overflow-hidden w-full max-w-[1600px] mx-auto px-6 md:px-12 py-16">
        <ScrollReveal>
          <div className="mb-8 flex items-center gap-4 text-[10px] uppercase tracking-[0.3em] text-steel/70 font-researcher">
            <span>06</span>
            <span className="h-px w-12 bg-gold-lo/60 dark:bg-gold-lo/60 light:bg-black/10"></span>
            <span className="text-gold-ink font-black text-[13px] md:text-[15px] tracking-[0.4em]">Open Source</span>
          </div>
          
          <div className="mb-12">
            <WordReveal
              text="Consistency is"
              accentText="Magnetic."
              className="font-display max-w-5xl text-[clamp(1.5rem,3.5vw,4rem)] font-black leading-[0.9] tracking-[-0.03em] text-ink"
            />
          </div>
          
          <GithubContributions username="septilex" />
        </ScrollReveal>
      </section>




      {/* Section 7: Credentials */}
      <Credentials />

      {/* Section 8: Journey */}
      <section id="journey" className="relative mx-auto max-w-[1600px] px-6 py-32 md:px-12 md:py-48">
        <div className="mb-8 flex items-center gap-4 text-[10px] uppercase tracking-[0.3em] text-steel/70 font-researcher">
          <span>08</span>
          <span className="h-px w-12 bg-gold-lo/60 dark:bg-gold-lo/60 light:bg-black/10"></span>
          <span className="text-gold-ink font-black text-[13px] md:text-[15px] tracking-[0.4em]">Journey</span>
        </div>

        <WordReveal
          text="My vision towards"
          accentText="what I am striving to."
          className="font-display mb-24 max-w-5xl text-[clamp(1.5rem,3.5vw,4rem)] font-black leading-[0.9] tracking-[-0.03em] text-marble dark:text-marble light:text-ink"
        />

        {/* Timeline Grid — line draws in on scroll, dots spring in */}
        <JourneyTimeline timeline={timeline} />
      </section>

      {/* Section 9: Contact */}
      <section id="contact" className="relative overflow-hidden">
        <div className="mx-auto max-w-[1600px] px-6 py-32 md:px-12 md:py-48">
          <div className="mb-8 flex items-center gap-4 text-[10px] uppercase tracking-[0.3em] text-steel/70 font-researcher">
            <span>09</span>
            <span className="h-px w-12 bg-gold-lo/60 dark:bg-gold-lo/60 light:bg-black/10"></span>
            <span className="text-gold-ink font-black text-[13px] md:text-[15px] tracking-[0.4em]">Let&apos;s Talk</span>
          </div>

          <WordReveal
            text="Let's build the"
            accentText="future."
            className="font-display max-w-6xl text-[clamp(1.25rem,4vw,5rem)] font-black leading-[0.9] tracking-[-0.03em]"
          />

          <div className="mt-24 grid grid-cols-1 gap-16 md:grid-cols-12">
            {/* Form */}
            <ScrollReveal className="md:col-span-7">
              <form onSubmit={handleFormSubmit} className="space-y-6">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-[11px] uppercase tracking-[0.25em] text-[#6b6f74] dark:text-steel/90 font-bold font-researcher">
                      Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Your name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      disabled={formState === "loading" || formState === "success"}
                      className="flex w-full py-1 transition-colors h-12 rounded-none border-0 border-b border-ink-line/70 bg-transparent px-0 text-base text-marble placeholder:text-steel/55 focus:outline-none focus:border-gold-lo dark:text-marble dark:border-ink-line/70 dark:placeholder:text-steel/55 light:text-black light:border-black/20 focus:ring-0"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-[11px] uppercase tracking-[0.25em] text-[#6b6f74] dark:text-steel/90 font-bold font-researcher">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="you@domain.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={formState === "loading" || formState === "success"}
                      className="flex w-full py-1 transition-colors h-12 rounded-none border-0 border-b border-ink-line/70 bg-transparent px-0 text-base text-marble placeholder:text-steel/55 focus:outline-none focus:border-gold-lo dark:text-marble dark:border-ink-line/70 dark:placeholder:text-steel/55 light:text-black light:border-black/20 focus:ring-0"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-[11px] uppercase tracking-[0.25em] text-[#6b6f74] dark:text-steel/90 font-bold font-researcher">
                    Tell me about it
                  </label>
                  <textarea
                    required
                    rows={4}
                    placeholder="A project, an idea, anything..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    disabled={formState === "loading" || formState === "success"}
                    className="flex w-full py-2 transition-colors rounded-none border-0 border-b border-ink-line/70 bg-transparent px-0 text-base text-marble placeholder:text-steel/55 focus:outline-none focus:border-gold-lo dark:text-marble dark:border-ink-line/70 dark:placeholder:text-steel/55 light:text-black light:border-black/20 focus:ring-0 resize-none"
                  />
                </div>
                <Magnetic strength={0.2} className="mt-4">
                  <GlowButton
                  type="submit"
                  disabled={formState === "loading" || formState === "success"}
                  mode="rotate"
                  blur="medium"
                  colors={["var(--gold)", "#a87530", "#805823", "#f3cd75"]}
                  variant="unstyled"
                  wrapperClassName="mt-4"
                  className="group relative inline-flex items-center gap-3 overflow-hidden rounded-full gold-metal border border-gold-lo/60 px-7 py-4 text-sm font-medium text-[#14181c] transition-all hover:shadow-[0_0_60px_rgba(var(--gold-rgb),0.45),inset_0_1px_0_rgba(255,220,180,0.4)] disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {formState === "loading" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Transmitting...
                    </>
                  ) : formState === "success" ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-green-950" />
                      Transmission Received!
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Send transmission
                      <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </>
                  )}
                  </GlowButton>
                </Magnetic>
              </form>
            </ScrollReveal>

            {/* Direct details */}
            <ScrollReveal
              className="md:col-span-4 md:col-start-9 space-y-8"
            >
              <div>
                <div className="text-[10px] uppercase tracking-[0.25em] text-steel/70 font-semibold font-researcher">
                  Direct
                </div>
                <a
                  href={`mailto:${identity.email}`}
                  className="font-display mt-2 block text-2xl tracking-tight hover:text-[#a9aaac] md:text-3xl text-marble dark:text-marble light:text-ink transition-colors"
                >
                  {identity.email}
                </a>
              </div>

              <div className="space-y-3 pt-4">
                {[
                  {
                    label: "Github",
                    href: identity.github,
                    icon: <Github className="h-4 w-4" />,
                  },
                  {
                    label: "LinkedIn",
                    href: identity.linkedin,
                    icon: <Linkedin className="h-4 w-4" />,
                  },
                  {
                    label: "Email",
                    href: `mailto:${identity.email}`,
                    icon: <Mail className="h-4 w-4" />,
                  },
                ].map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between border-b border-ink-line/55 dark:border-ink-line/55 light:border-black/10 py-3 text-sm transition-colors hover:text-marble text-steel"
                  >
                    <span className="flex items-center gap-3 text-[#a9aaac] group-hover:text-gold-ink transition-colors">
                      {social.icon}
                      {social.label}
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-steel/55 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-gold-ink" />
                  </a>
                ))}
              </div>
            </ScrollReveal>
          </div>
        </div>

        {/* Footer Accent bar / text */}
        <div className="relative border-t border-ink-line/55 dark:border-ink-line/55 light:border-black/10 overflow-hidden">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute inset-x-0 bottom-0 h-full bg-[radial-gradient(ellipse_at_50%_120%,rgba(var(--gold-rgb),0.28),rgba(var(--gold-lo-rgb),0.12)_30%,transparent_60%)]"></div>
            <div className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-gold/60 to-transparent"></div>
          </div>

          <div className="relative mx-auto max-w-[1600px] px-6 py-16 md:px-12">
            <ScrollReveal>
              <h3 className="font-montserrat text-balance text-[clamp(3.5rem,12vw,12rem)] font-black leading-[0.85] tracking-[-0.06em] text-marble dark:text-marble light:text-ink text-glow">
                HIRE ME !!
              </h3>
            </ScrollReveal>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 text-[10px] uppercase tracking-[0.3em] text-steel/70 font-semibold font-researcher">
              <span>© 2026 · All systems imagined</span>
              <span>Crafted in the dark · v0.26</span>
              <span>Made with code, motion & care</span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
