"use client";

import { backgroundRecords } from "@/lib/portfolio";
import React from "react";
import { ScrollReveal } from "./ScrollReveal";

export const About = () => {
  return (
    <section
      id="education"
      className="relative mx-auto max-w-[1600px] px-6 md:px-12"
    >
      {/* ── Section layout: flex column, generous spacing for scrolling ──
          Entry titles keep their 1.25× horizontal stretch, but a CSS transform
          doesn't change the layout box, so each title is capped at 80% of the
          column (1 / 1.25): it wraps inside that box and the stretched result
          ends exactly at the column edge instead of 50–230px past it. */}
      <div className="flex flex-col gap-24 py-24 md:gap-40 md:py-36">

        {/* ── SECTION HEADER ── */}
        <div className="mb-8 flex items-center gap-4 text-[10px] uppercase tracking-[0.3em] text-steel/70 font-researcher">
          <span>02</span>
          <span className="h-px w-12 bg-gold-lo/60 dark:bg-gold-lo/60 light:bg-black/10"></span>
          <span className="text-gold-ink font-black text-[13px] md:text-[15px] tracking-[0.4em]">About</span>
        </div>


        {/* ══════════════════════════════════════════════════════════
            ENTRY 1 — SRM University AP  (top-right)
        ══════════════════════════════════════════════════════════ */}
        <div className="relative">
          {/* Decorative watermark year */}
          <div
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden"
            style={{ zIndex: 0, pointerEvents: "none", userSelect: "none" }}
          >
            <span
              className="font-researcher absolute right-[0%] top-[50%] -translate-y-[50%] text-[9rem] md:text-[15rem] lg:text-[20rem] font-semibold leading-none tracking-tighter"
              style={{ color: "rgb(58, 50, 43)", opacity: 0.10 }}
            >
              2028
            </span>
          </div>

          {/* Content */}
          <ScrollReveal stagger className="relative z-10 flex w-full flex-col items-end text-right">
              {/* Arrow */}
              <div className="mb-4 flex items-center gap-2">
                <span className="font-researcher text-sm text-gold-ink">&larr;</span>
                <div className="h-px w-14 md:w-24 bg-gold" />
              </div>

              {/* Institution */}
              <h3 className="font-geist max-w-[80%] text-[1.75rem] md:text-[3.25rem] lg:text-[5rem] font-black leading-[0.9] tracking-tighter text-marble dark:text-marble light:text-ink scale-x-[1.25] origin-right inline-block">
                {backgroundRecords[0].title}
              </h3>

              {/* Degree */}
              <h4 className="font-syne mt-2 text-[1.375rem] md:text-[2.75rem] lg:text-[3.25rem] font-black leading-[0.9] tracking-tighter gold-text">
                {backgroundRecords[0].organization}
              </h4>

              {/* Subtitle */}
              <p className="font-syne mt-4 text-base md:text-2xl lg:text-[30px] font-semibold tracking-wide text-steel dark:text-steel light:text-steel-ink">
                {backgroundRecords[0].description}
              </p>

              {/* CGPA */}
              <div className="mt-6 flex flex-col items-end">
                <span className="font-researcher text-[12px] md:text-[14px] font-bold uppercase tracking-[0.25em] text-steel dark:text-steel light:text-steel-ink">
                  {backgroundRecords[0].metricLabel}
                </span>
                <span className="mt-1 font-syne text-2xl md:text-3xl lg:text-4xl font-black tracking-tighter gold-text">
                  {backgroundRecords[0].metric}
                </span>
              </div>

              {/* Location & years */}
              <div className="mt-4 flex flex-col items-end gap-1 font-researcher text-[9px] md:text-[10px] font-bold uppercase tracking-[0.25em] text-steel dark:text-steel light:text-steel-ink">
                <span>{backgroundRecords[0].location}</span>
                <span>{backgroundRecords[0].dates}</span>
              </div>
          </ScrollReveal>
        </div>


        {/* ══════════════════════════════════════════════════════════
            ENTRY 2 — Geethanjali Olympiad School  (left)
        ══════════════════════════════════════════════════════════ */}
        <div className="relative">
          {/* Decorative watermark year */}
          <div
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden"
            style={{ zIndex: 0, pointerEvents: "none", userSelect: "none" }}
          >
            <span
              className="font-researcher absolute left-[0%] top-[50%] -translate-y-[50%] text-[9rem] md:text-[15rem] lg:text-[20rem] font-semibold leading-none tracking-tighter"
              style={{ color: "rgb(58, 50, 43)", opacity: 0.10 }}
            >
              2024
            </span>
          </div>

          {/* Content */}
          <ScrollReveal stagger className="relative z-10 flex w-full flex-col items-start text-left">
              {/* Arrow */}
              <div className="mb-4 flex items-center gap-2">
                <div className="h-px w-14 md:w-24 bg-gold" />
                <span className="font-researcher text-sm text-gold-ink">&rarr;</span>
              </div>

              {/* Institution */}
              <h3 className="font-geist max-w-[80%] text-[1.75rem] md:text-[3.25rem] lg:text-[5rem] font-black leading-[0.9] tracking-tighter text-marble dark:text-marble light:text-ink inline-block scale-x-[1.25] origin-left">
                {backgroundRecords[1].title}
              </h3>

              {/* Board */}
              <h4 className="font-syne mt-2 text-[1.375rem] md:text-[2.75rem] lg:text-[3.25rem] font-black leading-[0.9] tracking-tighter gold-text">
                {backgroundRecords[1].organization}
              </h4>

              {/* Subjects */}
              <p className="mt-4 font-syne text-base md:text-2xl lg:text-[30px] font-semibold tracking-wide text-steel dark:text-steel light:text-steel-ink">
                {backgroundRecords[1].description}
              </p>

              {/* Percentage */}
              <div className="mt-6 flex flex-col items-start">
                <span className="font-researcher text-[12px] md:text-[14px] font-bold uppercase tracking-[0.25em] text-steel dark:text-steel light:text-steel-ink">
                  {backgroundRecords[1].metricLabel}
                </span>
                <span className="mt-1 font-syne text-2xl md:text-3xl lg:text-4xl font-black tracking-tighter gold-text">
                  {backgroundRecords[1].metric}
                </span>
              </div>

              {/* Location & years */}
              <div className="mt-4 flex flex-col items-start gap-1 font-researcher text-[9px] md:text-[10px] font-bold uppercase tracking-[0.25em] text-steel dark:text-steel light:text-steel-ink">
                <span>{backgroundRecords[1].location}</span>
                <span>{backgroundRecords[1].dates}</span>
              </div>
          </ScrollReveal>
        </div>


        {/* ══════════════════════════════════════════════════════════
            ENTRY 3 — Google Student Ambassador (right)
        ══════════════════════════════════════════════════════════ */}
        <div className="relative">
          {/* Decorative watermark year */}
          <div
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden"
            style={{ zIndex: 0, pointerEvents: "none", userSelect: "none" }}
          >
            <span
              className="font-researcher absolute right-[0%] top-[50%] -translate-y-[50%] text-[9rem] md:text-[15rem] lg:text-[20rem] font-semibold leading-none tracking-tighter"
              style={{ color: "rgb(58, 50, 43)", opacity: 0.10 }}
            >
              2026
            </span>
          </div>

          {/* Content */}
          <ScrollReveal stagger className="relative z-10 flex w-full flex-col items-end text-right">
              {/* Arrow */}
              <div className="mb-4 flex items-center gap-2">
                <span className="font-researcher text-sm text-gold-ink">&larr;</span>
                <div className="h-px w-14 md:w-24 bg-gold" />
              </div>

              {/* Institution/Role */}
              <h3 className="font-geist max-w-[80%] text-[1.75rem] md:text-[3.25rem] lg:text-[5rem] font-black leading-[0.9] tracking-tighter text-marble dark:text-marble light:text-ink inline-block scale-x-[1.25] origin-right">
                {backgroundRecords[2].title}
              </h3>

              {/* Organization */}
              <h4 className="font-syne mt-2 text-[1.375rem] md:text-[2.75rem] lg:text-[3.25rem] font-black leading-[0.9] tracking-tighter gold-text">
                {backgroundRecords[2].organization}
              </h4>

              {/* Description */}
              <p className="font-syne mt-6 max-w-2xl text-sm md:text-xl lg:text-[22px] font-medium leading-relaxed tracking-wide text-steel dark:text-steel light:text-steel-ink">
                {backgroundRecords[2].description}
              </p>

              {/* Metric */}
              <div className="mt-8 flex flex-col items-end">
                <span className="font-researcher text-[12px] md:text-[14px] font-bold uppercase tracking-[0.25em] text-steel dark:text-steel light:text-steel-ink">
                  {backgroundRecords[2].metricLabel}
                </span>
                <span className="mt-1 font-syne text-2xl md:text-3xl lg:text-4xl font-black tracking-tighter gold-text">
                  {backgroundRecords[2].metric}
                </span>
              </div>

              {/* Location & years */}
              <div className="mt-4 flex flex-col items-end gap-1 font-researcher text-[9px] md:text-[10px] font-bold uppercase tracking-[0.25em] text-steel dark:text-steel light:text-steel-ink">
                <span>{backgroundRecords[2].location}</span>
                <span>{backgroundRecords[2].dates}</span>
              </div>
          </ScrollReveal>
        </div>


        {/* ══════════════════════════════════════════════════════════
            ENTRY 4 — Data Analyst Intern (left)
        ══════════════════════════════════════════════════════════ */}
        <div className="relative">
          {/* Decorative watermark year */}
          <div
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden"
            style={{ zIndex: 0, pointerEvents: "none", userSelect: "none" }}
          >
            <span
              className="font-researcher absolute left-[0%] top-[50%] -translate-y-[50%] text-[9rem] md:text-[15rem] lg:text-[20rem] font-semibold leading-none tracking-tighter"
              style={{ color: "rgb(58, 50, 43)", opacity: 0.10 }}
            >
              2026
            </span>
          </div>

          {/* Content */}
          <ScrollReveal stagger className="relative z-10 flex w-full flex-col items-start text-left">
              {/* Arrow */}
              <div className="mb-4 flex items-center gap-2">
                <div className="h-px w-14 md:w-24 bg-gold" />
                <span className="font-researcher text-sm text-gold-ink">&rarr;</span>
              </div>

              {/* Institution/Role */}
              <h3 className="font-geist max-w-[80%] text-[1.75rem] md:text-[3.25rem] lg:text-[5rem] font-black leading-[0.9] tracking-tighter text-marble dark:text-marble light:text-ink inline-block scale-x-[1.25] origin-left">
                {backgroundRecords[3].title}
              </h3>

              {/* Organization */}
              <h4 className="font-syne mt-2 text-[1.375rem] md:text-[2.75rem] lg:text-[3.25rem] font-black leading-[0.9] tracking-tighter gold-text">
                {backgroundRecords[3].organization}
              </h4>

              {/* Description */}
              <p className="font-syne mt-6 max-w-2xl text-sm md:text-xl lg:text-[22px] font-medium leading-relaxed tracking-wide text-steel dark:text-steel light:text-steel-ink">
                {backgroundRecords[3].description}
              </p>

              {/* Metric */}
              <div className="mt-8 flex flex-col items-start">
                <span className="font-researcher text-[12px] md:text-[14px] font-bold uppercase tracking-[0.25em] text-steel dark:text-steel light:text-steel-ink">
                  {backgroundRecords[3].metricLabel}
                </span>
                <span className="mt-1 font-syne text-2xl md:text-3xl lg:text-4xl font-black tracking-tighter gold-text">
                  {backgroundRecords[3].metric}
                </span>
              </div>

              {/* Location & years */}
              <div className="mt-4 flex flex-col items-start gap-1 font-researcher text-[9px] md:text-[10px] font-bold uppercase tracking-[0.25em] text-steel dark:text-steel light:text-steel-ink">
                <span>{backgroundRecords[3].location}</span>
                <span>{backgroundRecords[3].dates}</span>
              </div>
          </ScrollReveal>
        </div>

      </div>
    </section>
  );
};
