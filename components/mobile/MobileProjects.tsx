"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Code2 as Github, ExternalLink } from "lucide-react";
import { projects } from "@/lib/portfolio";
import { SectionHeading } from "./MobileSectionHeading";
import s from "./mobile.module.css";

export function MobileProjects() {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const go = (index: number) => {
    const container = track.current;
    const item = container?.children[index] as HTMLElement | undefined;
    if (container && item) container.scrollTo({ left: item.offsetLeft - (container.firstElementChild as HTMLElement).offsetLeft, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  return <section id="projects" className={`${s.section} ${s.projects}`} aria-roledescription="carousel" aria-label="Selected projects">
    <SectionHeading label={`Selected work / ${projects.length} projects`}>Ideas, made real.</SectionHeading>
    <p className={s.sectionIntro}>Intelligent products. Thoughtful experiences. Swipe to explore.</p>
    <div ref={track} className={s.projectTrack} tabIndex={0} aria-label="Swipe or use left and right arrow keys to explore projects" onKeyDown={event => { if (event.target !== event.currentTarget) return; if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); go(Math.max(0, Math.min(projects.length - 1, active + (event.key === "ArrowRight" ? 1 : -1)))); } }} onScroll={() => { const container = track.current; if (!container) return; const children = Array.from(container.children) as HTMLElement[]; const nearest = children.reduce((best, child, i) => Math.abs(child.offsetLeft - children[0].offsetLeft - container.scrollLeft) < Math.abs(children[best].offsetLeft - children[0].offsetLeft - container.scrollLeft) ? i : best, 0); setActive(nearest); }}>
      {projects.map((project, i) => <article className={s.projectCard} key={project.title} aria-roledescription="slide" aria-label={`${i + 1} of ${projects.length}: ${project.title}`}>
        <a href={project.link} target="_blank" rel="noreferrer" className={s.projectPreview} aria-label={`View ${project.title} live`}><Image src={project.image} alt={`${project.title} project preview`} width={960} height={600} sizes="(min-width: 700px) 65vw, 88vw" /></a>
        <div className={s.projectBody}><div className={s.projectMeta}><span>{project.cat}</span><span>{project.status} · {project.year}</span></div><h3>{project.title}</h3><p>{project.desc}</p><ul className={s.tags}>{project.tags.map(tag => <li key={tag}>{tag}</li>)}</ul><div className={s.projectLinks}><a href={project.link} target="_blank" rel="noreferrer"><ExternalLink size={16} />Live demo</a><a href={project.github} target="_blank" rel="noreferrer"><Github size={17} />GitHub</a></div></div>
      </article>)}
    </div>
    <div className={s.carouselControls}><button className={s.iconButton} disabled={active === 0} onClick={() => go(active - 1)} aria-label="Previous project"><ChevronLeft /></button><span aria-live="polite" aria-atomic="true">{String(active + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}</span><button className={s.iconButton} disabled={active === projects.length - 1} onClick={() => go(active + 1)} aria-label="Next project"><ChevronRight /></button></div>
    <div className={s.projectIndicators} aria-label="Choose project">{projects.map((project, i) => <button key={project.title} onClick={() => go(i)} aria-label={`Show ${project.title}`} aria-current={i === active ? "true" : undefined}><span /></button>)}</div>
  </section>;
}
