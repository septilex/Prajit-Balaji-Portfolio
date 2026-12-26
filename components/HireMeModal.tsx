"use client";
import { identity } from "@/lib/portfolio";

import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import { X, Sparkles, CheckCircle2, Loader2, Download } from "lucide-react";
import { Magnetic } from "@/components/ui/Magnetic";
import { toCanvas, getFontEmbedCSS } from "html-to-image";
import { Genie } from "@/lib/genie";
import { onIntroPhase } from "@/lib/intro";
import { sendContactInquiry } from "@/lib/contact";
import { useHireMeOpen, closeHireMe, hireMeReady, markHireMeReady } from "@/lib/hireMe";

type FormErrors = { name?: string; email?: string; projectDetails?: string };


/**
 * An empty field's hint, drawn as ordinary text over the field rather than
 * as a native placeholder: the snapshot behind the opening animation can't
 * copy ::placeholder styling, so native hints were drawn dark in the
 * animation and turned grey when the real panel appeared.
 */
function FieldHint({ text }: { text: string }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute left-4 right-4 top-3 select-none truncate text-sm leading-5 text-[var(--fg-primary)]/50"
    >
      {text}
    </span>
  );
}

// ────────────────────────────────────────────────────────────────────────────────
// ModalContent - Extracted to allow rendering an invisible copy for instant pre-capture
// ────────────────────────────────────────────────────────────────────────────────
const ModalContent = React.forwardRef<HTMLDivElement, { 
  name: string, 
  email: string, 
  projectDetails: string, 
  formState: string, 
  errors: FormErrors,
  submitError?: string,
  isCaptureMode?: boolean,
  setName?: (v: string) => void,
  setEmail?: (v: string) => void,
  setProjectDetails?: (v: string) => void,
  handleSubmit?: (e: React.FormEvent) => void,
  onClose?: () => void
}>((props, ref) => {
  const { name, email, projectDetails, formState, errors, submitError, isCaptureMode, setName, setEmail, setProjectDetails, handleSubmit, onClose } = props;

  return (
    <div
      ref={ref}
      role={isCaptureMode ? undefined : "dialog"}
      aria-modal={isCaptureMode ? undefined : "true"}
      aria-labelledby={isCaptureMode ? undefined : "hire-me-title"}
      tabIndex={-1}
      className={`relative w-full max-w-[1100px] max-h-[90vh] lg:w-auto lg:max-w-none lg:max-h-[97vh] overflow-y-auto overflow-x-hidden overscroll-contain rounded-[28px] md:rounded-[36px] border border-[var(--border-medium)] p-6 md:p-8 lg:py-4 lg:pl-10 lg:pr-[72px] shadow-[0_25px_70px_rgba(0,0,0,0.6),0_0_35px_rgba(var(--gold-rgb),0.15)] custom-scrollbar bg-[var(--bg-card)]`}
    >

      {/* Ambient gold glow in the top corner. A radial gradient, not a blur
          filter, so the snapshot used by the opening animation matches it. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-20 h-52 w-52 rounded-full bg-[radial-gradient(circle,rgba(var(--gold-rgb),0.12)_0%,rgba(var(--gold-rgb),0.06)_40%,transparent_70%)]"
      />
      {/* Glass specular sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[28px] md:rounded-[36px] bg-[linear-gradient(135deg,rgba(255,255,255,0.06)_0%,rgba(255,255,255,0.02)_30%,transparent_60%)]"
      />

      {/* Close Button - Absolute */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close modal"
        className="group gold-metal absolute right-6 top-6 z-[60] flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold-lo/60 text-[#14181c] shadow-[0_2px_10px_rgba(var(--gold-rgb),0.35)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-lo md:right-8 md:top-8 lg:right-[18px] lg:top-5"
      >
        <X aria-hidden="true" strokeWidth={2.5} className="h-4 w-4 transition-transform duration-200 group-hover:rotate-90" />
      </button>

      {/* Two Column Layout Grid */}
      <div className="relative z-10 grid grid-cols-1 gap-10 md:gap-14 lg:grid-cols-[clamp(340px,30vw,460px)_auto] lg:gap-10 items-center">
        
        {/* LEFT COLUMN - CONTACT FORM */}
        <div className="flex flex-col">
          {/* Header */}
          <div>
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.3em] text-gold-ink font-researcher">
              <Sparkles className="h-3.5 w-3.5 text-gold-ink" />
              <span>Availability • Open for Work</span>
            </div>
            <h3
              id={isCaptureMode ? undefined : "hire-me-title"}
              className="font-montserrat mt-2 text-2xl font-black tracking-tight text-[var(--fg-primary)] md:text-3xl pr-12 lg:pr-0"
            >
              Let&apos;s Build Together.
            </h3>
            <p className="font-syne mt-1 text-[13px] font-medium text-[var(--fg-mute)]">
              Have an ambitious vision or project in mind? Tell me about it.
            </p>
          </div>

          {/* Form */}
          <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
            {/* Name */}
            <div>
              <label htmlFor={isCaptureMode ? undefined : "hire-name"} className="mb-1.5 block text-[10px] uppercase tracking-[0.25em] text-[var(--fg-mute)] font-semibold font-researcher">
                Name <span className="text-gold-ink">*</span>
              </label>
              <div className="relative">
                <input
                  id={isCaptureMode ? undefined : "hire-name"}
                  required
                  autoComplete="name"
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name && !isCaptureMode ? "hire-name-error" : undefined}
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName?.(e.target.value);
                  }}
                  disabled={formState === "loading" || formState === "success"}
                  className={`w-full rounded-2xl border bg-[var(--bg-elev)]/60 px-4 py-3 text-sm text-[var(--fg-primary)] transition-all duration-200 focus:border-gold-lo focus:outline-none focus:ring-1 focus:ring-gold-lo/50 ${
                    errors.name ? "border-red-500/80" : "border-[var(--border-subtle)]"
                  }`}
                />
                {!name && <FieldHint text="Alex Rivera" />}
              </div>
              {!isCaptureMode && errors.name && <p id="hire-name-error" className="mt-1 text-sm text-red-600">{errors.name}</p>}
            </div>

            {/* Email */}
            <div>
              <label htmlFor={isCaptureMode ? undefined : "hire-email"} className="mb-1.5 block text-[10px] uppercase tracking-[0.25em] text-[var(--fg-mute)] font-semibold font-researcher">
                Email <span className="text-gold-ink">*</span>
              </label>
              <div className="relative">
                <input
                  id={isCaptureMode ? undefined : "hire-email"}
                  required
                  autoComplete="email"
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email && !isCaptureMode ? "hire-email-error" : undefined}
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail?.(e.target.value);
                  }}
                  disabled={formState === "loading" || formState === "success"}
                  className={`w-full rounded-2xl border bg-[var(--bg-elev)]/60 px-4 py-3 text-sm text-[var(--fg-primary)] transition-all duration-200 focus:border-gold-lo focus:outline-none focus:ring-1 focus:ring-gold-lo/50 ${
                    errors.email ? "border-red-500/80" : "border-[var(--border-subtle)]"
                  }`}
                />
                {!email && <FieldHint text="alex@company.com" />}
              </div>
              {!isCaptureMode && errors.email && <p id="hire-email-error" className="mt-1 text-sm text-red-600">{errors.email}</p>}
            </div>

            {/* What are you looking to build? */}
            <div>
              <label htmlFor={isCaptureMode ? undefined : "hire-details"} className="mb-1.5 block text-[10px] uppercase tracking-[0.25em] text-[var(--fg-mute)] font-semibold font-researcher">
                What are you looking to build? <span className="text-gold-ink">*</span>
              </label>
              <div className="relative">
                <textarea
                  id={isCaptureMode ? undefined : "hire-details"}
                  required
                  aria-invalid={!!errors.projectDetails}
                  aria-describedby={errors.projectDetails && !isCaptureMode ? "hire-details-error" : undefined}
                  rows={4}
                  value={projectDetails}
                  onChange={(e) => {
                    setProjectDetails?.(e.target.value);
                  }}
                  disabled={formState === "loading" || formState === "success"}
                  className={`w-full rounded-2xl border bg-[var(--bg-elev)]/60 px-4 py-3 text-sm text-[var(--fg-primary)] transition-all duration-200 focus:border-gold-lo focus:outline-none focus:ring-1 focus:ring-gold-lo/50 resize-none ${
                    errors.projectDetails ? "border-red-500/80" : "border-[var(--border-subtle)]"
                  }`}
                />
                {!projectDetails && <FieldHint text="Tell me about your product, timeline, vision, or role..." />}
              </div>
              {!isCaptureMode && errors.projectDetails && <p id="hire-details-error" className="mt-1 text-sm text-red-600">{errors.projectDetails}</p>}
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <Magnetic strength={0.2} className="w-full">
                <button
                  type="submit"
                  disabled={isCaptureMode || formState === "loading" || formState === "success"}
                  className="font-syne group relative flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-full gold-metal border border-gold-lo/60 px-6 py-3.5 text-sm font-bold tracking-wider uppercase text-[#14181c] shadow-[0_0_25px_rgba(var(--gold-rgb),0.35)]"
                >
                  {formState === "loading" && <Loader2 className="h-4 w-4 animate-spin" />}
                  {formState === "success" && <CheckCircle2 className="h-4 w-4" />}
                  <span className="font-syne">{formState === "loading" ? "SENDING..." : formState === "success" ? "INQUIRY SENT" : "SEND INQUIRY"}</span>
                </button>
              </Magnetic>
            </div>

            {!isCaptureMode && submitError && <p role="alert" className="text-sm text-red-600">{submitError}</p>}
            {!isCaptureMode && formState === "success" && <p role="status" className="text-sm text-[var(--fg-primary)]">Thanks! Your inquiry has been sent.</p>}

            {/* Download Resume Button */}
            <div className="flex justify-center">
              <Magnetic strength={0.3}>
                <a href={identity.resume} download="Prajit_Balaji_Resume.pdf" className="font-syne group flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--fg-mute)] px-4 py-2">
                  <Download className="h-4 w-4" />
                  DOWNLOAD MY RESUME
                </a>
              </Magnetic>
            </div>

            {/* Subtle direct email hint */}
            <div className="pt-1 text-center">
              <span className="text-[11px] text-[var(--fg-mute)]/75 font-syne">
                Prefer direct contact?{" "}
                <a href={`mailto:${identity.email}`} className="text-gold-ink underline">{identity.email}</a>
              </span>
            </div>
          </form>
        </div>

        {/* RIGHT COLUMN - RESUME PREVIEW */}
        <div className="flex flex-col pt-4 lg:pt-0 w-full items-center justify-center">
          {/* Resume Card. On wide screens it is as tall as the window allows
              (97vh less the panel's padding and border), unless the form
              beside it leaves too little width. */}
          <div 
            className="relative w-full max-w-[640px] lg:max-w-none lg:w-[min(calc((97vh-34px)*210/297),calc(100vw-clamp(340px,30vw,460px)-190px))] mx-auto rounded-[16px] bg-white shadow-[0_4px_24px_rgba(0,0,0,0.08)] overflow-hidden" 
            style={{ aspectRatio: "210 / 297" }} // A4, like the PDF
          >
            {/* A rendered image of the resume's first page. The PDF used to sit
                here in an iframe: a snapshot can't capture a PDF viewer, so the
                opening animation showed a placeholder that then popped into the
                PDF, and the viewer was heavy to start. */}
            {/* eslint-disable-next-line @next/next/no-img-element -- a plain same-origin file the snapshot can inline */}
            <img
              src="/resume-preview.webp"
              alt={isCaptureMode ? "" : "Preview of Prajit Balaji's resume"}
              decoding="async"
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover object-top"
            />
            <div className="absolute inset-0 z-10" />
          </div>
        </div>
      </div>
    </div>
  );
});

ModalContent.displayName = "ModalContent";


// ────────────────────────────────────────────────────────────────────────────────
// Main Modal
// ────────────────────────────────────────────────────────────────────────────────
// Opening and closing play a macOS Genie warp between the Hire Me button and
// the panel (lib/genie.ts). The warp draws a snapshot of the panel, so the
// snapshot is kept current: first from a hidden copy before the panel has ever
// opened, then from the live panel shortly after each edit.

/** Room around the panel, in px, for its drop shadow in the snapshot. */
const SHADOW_BLEED = 100;

/** The element the panel warps into and out of. */
function genieOrigin(): Element | null {
  const button = document.querySelector('[aria-label="Hire Me"]');
  if (button && button.getClientRects().length) return button;
  // Phones and tablets: the Hire Me button is hidden; use the menu button.
  return document.querySelector('[aria-controls="site-menu"]');
}

/** Stand-in for the warp when no snapshot could be made: the panel grows out of the button. */
function growFromOrigin(dialog: HTMLElement, reverse = false): Animation | null {
  const origin = genieOrigin()?.getBoundingClientRect();
  if (!origin || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  const panel = dialog.getBoundingClientRect();
  const x = origin.left + origin.width / 2 - (panel.left + panel.width / 2);
  const y = origin.top + origin.height / 2 - (panel.top + panel.height / 2);
  return dialog.animate(
    [{ opacity: 0, transform: `translate(${x}px, ${y}px) scale(0.12)` }, { opacity: 1, transform: "none" }],
    { duration: 480, easing: "cubic-bezier(0.16, 1, 0.3, 1)", direction: reverse ? "reverse" : "normal", fill: reverse ? "both" : "backwards" },
  );
}

export function HireMeModal() {
  const isOpen = useHireMeOpen();
  const onClose = closeHireMe;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [projectDetails, setProjectDetails] = useState("");
  const [formState, setFormState] = useState<"idle" | "loading" | "success">("idle");
  const [errors, setErrors] = useState<{ name?: string; email?: string; projectDetails?: string }>({});

  const [submitError, setSubmitError] = useState("");
  const submittingRef = useRef(false);
  /** Whether the current press began outside the panel. */
  const pressedOutsideRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  const hiddenCaptureRef = useRef<HTMLDivElement>(null);
  const genieRef = useRef<Genie | null>(null);
  const fontCssRef = useRef<string | null>(null);
  /** What the panel showed when its current snapshot was taken. */
  const snapshotKeyRef = useRef("");
  const contentKey = JSON.stringify([name, email, projectDetails, formState, errors, submitError]);
  const contentKeyRef = useRef(contentKey);
  useEffect(() => { contentKeyRef.current = contentKey; }, [contentKey]);
  const captureTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [scrollbarWidth, setScrollbarWidth] = useState(0);
  /** The hidden copy is only needed until the first snapshot exists. */
  const [needsPrecapture, setNeedsPrecapture] = useState(true);
  /** True once the panel has fully opened (the warp has finished). */
  const [settled, setSettled] = useState(false);

  const snapshot = useCallback(async (el: HTMLElement) => {
    if (fontCssRef.current === null) fontCssRef.current = await getFontEmbedCSS(el);
    // Captured with a SHADOW_BLEED margin so the panel's drop shadow is part
    // of the picture: it travels with the warp instead of popping in at the
    // end of an open (and vanishing at the start of a close).
    return toCanvas(el, {
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      fontEmbedCSS: fontCssRef.current,
      skipAutoScale: true,
      width: el.offsetWidth + SHADOW_BLEED * 2,
      height: el.offsetHeight + SHADOW_BLEED * 2,
      // The panel keeps its own size: `width`/`height` above would otherwise
      // stretch it over the margin, cutting off its far edge.
      style: { margin: `${SHADOW_BLEED}px`, width: `${el.offsetWidth}px`, height: `${el.offsetHeight}px`, overflow: "hidden", visibility: "visible", opacity: "1" },
    });
  }, []);

  // The warp. Created once, before the first paint, so the closed panel is
  // never visible; it keeps the live panel hidden until it is opened.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    let genie: Genie | null = null;
    try {
      genie = new Genie(dialog, genieOrigin, {
        duration: 560,
        bleed: SHADOW_BLEED,
        glow: getComputedStyle(document.documentElement).getPropertyValue("--gold-rgb").trim() || undefined,
        onOpened: () => setSettled(true),
        // Unlock scroll etc. only after the close has finished: the unlock
        // re-lays out the whole page, which stalled the close's first frames.
        onClosed: () => setSettled(false),
      });
    } catch (err) {
      console.warn("Genie unavailable, opening without the warp:", err);
    }
    genieRef.current = genie;
    return () => {
      genie?.destroy();
      genieRef.current = null;
    };
  }, []);

  // First snapshot, from the hidden copy, as soon as the panel mounts: that is
  // while the intro covers the page, so nobody sees the work and even the first
  // click gets the warp.
  useEffect(() => {
    let cancelled = false;
    const prepare = async () => {
      await document.fonts.ready;
      const node = hiddenCaptureRef.current;
      if (cancelled || !node || genieRef.current?.ready) return;
      const key = contentKeyRef.current;
      const canvas = await snapshot(node);
      if (cancelled) return;
      genieRef.current?.setSnapshot(canvas);
      snapshotKeyRef.current = key;
      setNeedsPrecapture(false);
    };
    prepare()
      .catch((err) => console.warn("Pre-capture failed:", err))
      .finally(() => { if (!cancelled) markHireMeReady(); });
    // Measured after the intro, which hides the page's scrollbar while it plays.
    const cancelPhase = onIntroPhase("done", () => {
      setScrollbarWidth(window.innerWidth - document.documentElement.clientWidth);
    });
    return () => { cancelled = true; cancelPhase(); };
  }, [snapshot]);

  // Open / close.
  useEffect(() => {
    const genie = genieRef.current;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!genie) {
      dialog.style.opacity = isOpen ? "" : "0";
      setSettled(isOpen);
      return;
    }
    if (isOpen) {
      // Clicked before the warp is ready: give it a moment rather than letting
      // the panel pop in without it.
      let cancelled = false;
      const open = () => {
        if (cancelled) return;
        const plain = !genie.ready;
        genie.open();
        if (plain) growFromOrigin(dialog);
      };
      if (genie.ready) open();
      else void Promise.race([hireMeReady, new Promise((resolve) => setTimeout(resolve, 1500))]).then(open);
      return () => { cancelled = true; };
    }
    if (!genie.ready && dialog.style.opacity !== "0") {
      const shrink = growFromOrigin(dialog, true);
      if (shrink) {
        shrink.onfinish = () => { genie.close(); shrink.cancel(); };
        return () => { shrink.onfinish = null; shrink.cancel(); };
      }
    }
    // Closing: if the panel changed since its last snapshot (typing, an
    // error message, the sent state), try for a fresh one so the warp shows
    // what was on screen, but never hold the close for more than ~150ms.
    if (captureTimer.current) clearTimeout(captureTimer.current);
    const key = contentKeyRef.current;
    if (key !== snapshotKeyRef.current && genie.ready && dialog.style.opacity !== "0") {
      let started = false;
      const start = () => {
        if (started) return;
        started = true;
        genie.close();
      };
      const timer = setTimeout(start, 150);
      snapshot(dialog)
        .then((canvas) => {
          if (started) return;
          genie.setSnapshot(canvas);
          snapshotKeyRef.current = key;
        })
        .catch(() => {})
        .finally(() => { clearTimeout(timer); start(); });
    } else {
      genie.close();
    }
  }, [isOpen, snapshot]);

  // While open, refresh the snapshot shortly after the panel changes, in idle
  // time, so closing rarely has to wait for one.
  useEffect(() => {
    if (!settled || contentKey === snapshotKeyRef.current) return;
    if (captureTimer.current) clearTimeout(captureTimer.current);
    captureTimer.current = setTimeout(() => {
      const run = () => {
        const dialog = dialogRef.current;
        const genie = genieRef.current;
        const key = contentKeyRef.current;
        if (!dialog || !genie || key === snapshotKeyRef.current || !genieRef.current?.ready) return;
        snapshot(dialog)
          .then((canvas) => {
            genie.setSnapshot(canvas);
            snapshotKeyRef.current = key;
          })
          .catch(() => {});
      };
      if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(run, { timeout: 300 });
      else run();
    }, 400);
    return () => {
      if (captureTimer.current) clearTimeout(captureTimer.current);
    };
  }, [settled, contentKey, snapshot]);

  // The panel's layout follows the window, so a resize (or a rotated phone)
  // needs a new snapshot, open or closed.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        setScrollbarWidth(window.innerWidth - document.documentElement.clientWidth);
        const dialog = dialogRef.current;
        const genie = genieRef.current;
        if (!dialog || !genie?.ready) return;
        const key = contentKeyRef.current;
        snapshot(dialog)
          .then((canvas) => {
            genie.setSnapshot(canvas);
            snapshotKeyRef.current = key;
          })
          .catch(() => {});
      }, 300);
    };
    window.addEventListener("resize", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", refresh);
    };
  }, [snapshot]);

  // Escape closes; Tab stays inside the dialog; focus returns to the opener.
  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeHireMe();
      }
      if (event.key !== "Tab" || !dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [tabindex="0"]'
      )).filter((element) => element.getClientRects().length > 0);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) {
        event.preventDefault();
        dialog.focus();
      } else if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      // The compact menu closes as the panel opens, taking its own Hire Me item with it.
      const returnTarget = opener?.getClientRects().length && !opener.closest("#site-menu") ? opener : document.querySelector<HTMLElement>('[aria-controls="site-menu"]');
      returnTarget?.focus({ preventScroll: true });
    };
  }, [isOpen]);

  // Once fully open: focus the dialog and stop the page behind from scrolling.
  // That is done by blocking scroll input outside the dialog rather than by
  // overflow:hidden on the body: removing the scrollbar re-laid out the whole
  // page, a ~300ms stall right after every open and close.
  useEffect(() => {
    if (!settled) return;
    const dialog = dialogRef.current;
    const SCROLL_KEYS = new Set([" ", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"]);
    const outside = (target: EventTarget | null) => !(target instanceof Node && dialog?.contains(target));
    const blockPointer = (e: Event) => { if (outside(e.target)) e.preventDefault(); };
    const blockKeys = (e: KeyboardEvent) => {
      if (SCROLL_KEYS.has(e.key) && outside(document.activeElement)) e.preventDefault();
    };
    window.addEventListener("wheel", blockPointer, { passive: false });
    window.addEventListener("touchmove", blockPointer, { passive: false });
    window.addEventListener("keydown", blockKeys);
    if (dialog && !dialog.contains(document.activeElement)) dialog.focus({ preventScroll: true });
    return () => {
      window.removeEventListener("wheel", blockPointer);
      window.removeEventListener("touchmove", blockPointer);
      window.removeEventListener("keydown", blockKeys);
    };
  }, [settled]);

  const validateForm = () => {
    const newErrors: { name?: string; email?: string; projectDetails?: string } = {};
    if (!name.trim()) newErrors.name = "Please provide your name";
    if (!email.trim()) newErrors.email = "Please provide your email";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) newErrors.email = "Please enter a valid email address";
    if (!projectDetails.trim()) newErrors.projectDetails = "Please describe what you are looking to build";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || formState === "success") return;
    setSubmitError("");
    if (!validateForm()) {
      requestAnimationFrame(() => dialogRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    submittingRef.current = true;
    setFormState("loading");
    try {
      await sendContactInquiry({ name, email, message: projectDetails });
      setFormState("success");
      setName("");
      setEmail("");
      setProjectDetails("");
      setErrors({});
    } catch (error) {
      setFormState("idle");
      setSubmitError(error instanceof Error ? error.message : "Unable to send. Please try again or email directly.");
    } finally {
      submittingRef.current = false;
    }
  };

  // The panel is centred in the area left of the page's scrollbar, which
  // stays in place while the panel is open.
  const layerStyle = { right: `${scrollbarWidth}px` };

  return (
    <>
      {/*
        PRE-CAPTURE NODE: an identical, never-visible copy used for the first
        snapshot, before the real panel has ever been shown. Removed once that
        snapshot exists; later snapshots come from the live panel.
      */}
      {needsPrecapture && (
        <div
          aria-hidden="true"
          inert
          className="fixed top-0 bottom-0 left-0 z-[-9999] pointer-events-none flex items-center justify-center p-4 sm:p-6 md:p-8 lg:p-0"
          style={layerStyle}
        >
          <ModalContent
            ref={hiddenCaptureRef}
            name={name}
            email={email}
            projectDetails={projectDetails}
            formState={formState}
            errors={errors}
            isCaptureMode={true}
          />
        </div>
      )}

      {/* No backdrop dimming, by design. */}
      <div
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={"native-cursor fixed top-0 bottom-0 left-0 z-[100] flex items-center justify-center p-4 sm:p-6 md:p-8 lg:p-0 " + (isOpen ? "pointer-events-auto" : "pointer-events-none")}
        style={layerStyle}
        // A click outside the panel closes it. The press must start outside too,
        // so dragging a text selection out of a field doesn't, and the second
        // half of a double-click on Hire Me is ignored.
        onPointerDown={(e) => { pressedOutsideRef.current = e.target === e.currentTarget; }}
        onClick={(e) => { if (e.target === e.currentTarget && pressedOutsideRef.current && e.detail < 2) onClose(); }}
      >
        <ModalContent
          name={name}
          email={email}
          projectDetails={projectDetails}
          formState={formState}
          errors={errors}
          ref={dialogRef}
          submitError={submitError}
          isCaptureMode={false}
          setName={(value) => { setName(value); setErrors((previous) => ({ ...previous, name: undefined })); setSubmitError(""); }}
          setEmail={(value) => { setEmail(value); setErrors((previous) => ({ ...previous, email: undefined })); setSubmitError(""); }}
          setProjectDetails={(value) => { setProjectDetails(value); setErrors((previous) => ({ ...previous, projectDetails: undefined })); setSubmitError(""); }}
          handleSubmit={handleSubmit}
          onClose={onClose}
        />
      </div>
    </>
  );
}
