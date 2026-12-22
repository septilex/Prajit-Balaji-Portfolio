"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { Download, Code2 as Github, BriefcaseBusiness as Linkedin, Mail, Camera as Instagram } from "lucide-react";
import { backgroundRecords, biography, heroStats, identity, portfolioStats, roles, tickerItems, timeline } from "@/lib/portfolio";
import { MobileNavigation } from "./MobileNavigation";
import { MobileDino } from "./MobileDino";
import { MobileProjects } from "./MobileProjects";
import { MobileCredentials } from "./MobileCredentials";
import { MobileExpertise } from "./MobileExpertise";
import { MobileGithub } from "./MobileGithub";
import { MobileContact } from "./MobileContact";
import { SectionHeading } from "./MobileSectionHeading";
import { useAutoReveal } from "@/lib/useReveal";
import { useSectionActivity } from "@/lib/useSectionActivity";
import s from "./mobile.module.css";

/** What glides in on the way down: section headings, paragraphs and cards. */
const REVEALED = [`section:not(#hero) > *:not(dialog, .${s.recordGrid}, .${s.credentials}, .${s.timeline})`, `.${s.recordGrid} > *`, `.${s.credentials} > *`, `.${s.timeline} > *`].join(", ");

export default function MobilePortfolio() {
  const root = useRef<HTMLDivElement>(null);
  useAutoReveal(root, REVEALED);
  useSectionActivity();
  useEffect(() => {
    // Restore incoming anchors after the selected presentation has loaded.
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
  }, []);
  return <div ref={root} className={s.portfolio} data-experience="mobile">
    <MobileNavigation />
    <main id="mobile-main">
      <section id="hero" className={`${s.section} ${s.hero}`}>
        <div className={s.heroCopy}>
          <p className={s.availability}><span /> Available for projects · 2026</p>
          <h1 className="hero-exit"><Image src="/mobile-hero-name-gold.webp" alt="PRAJIT BALAJI" width={1686} height={933} loading="eager" unoptimized /></h1>
          <p className={s.heroTitle}>{identity.title}</p>
          <div className={s.actions}><a className={s.primary} href="#projects">Explore my work</a><a className={s.secondary} href={identity.resume} download><Download size={17} /> Résumé</a></div>
        </div>
        <div className={s.heroScene}><MobileDino /><p className={s.sceneCaption}>A little curiosity. A lot of possibility.</p></div>
        <dl className={s.heroStats}>{heroStats.map(stat => <div key={stat.label}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>)}</dl>
      </section>

      <section id="about" className={`${s.section} ${s.about}`}>
        <SectionHeading label="Behind the work">A builder.<br /><em>Always curious.</em></SectionHeading>
        <div className={s.aboutGrid}>
          <figure className={s.portrait}><Image src={identity.portrait} alt="Prajit Balaji in a white shirt" width={600} height={720} sizes="(min-width: 700px) 35vw, 45vw" /><figcaption>{identity.fullName}<span>Engineer / Creator</span></figcaption></figure>
          <div className={s.biography}>{biography.map((parts, i) => <p key={i}>{parts.join("")}</p>)}</div>
        </div>
        <ul className={s.roleList}>{roles.map(role => <li key={role}>{role}</li>)}</ul>
        <details className={s.details}><summary>By the numbers</summary><dl className={s.metricGrid}>{portfolioStats.map(stat => <div key={stat.label}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>)}</dl></details>
      </section>

      <section id="education" className={s.section}>
        <SectionHeading label="Education">The foundations.</SectionHeading>
        <div className={s.recordGrid}>{backgroundRecords.slice(0, 2).map(record => <article className={s.educationCard} key={record.title}><p className={s.meta}>{record.dates}</p><h3>{record.title}</h3><p className={s.recordSubtitle}>{record.organization}</p><p>{record.description}</p><div className={s.recordFoot}><p><strong>{record.metric}</strong><span>{record.metricLabel}</span></p><p>{record.location}</p></div></article>)}</div>
      </section>

      <section id="experience" className={s.section}>
        <SectionHeading label="Experience">Learning.<br /><em>In the real world.</em></SectionHeading>
        <div className={s.recordGrid}>{backgroundRecords.slice(2).map(record => <article className={s.experienceCard} key={record.title}><h3>{record.title}</h3><p className={s.recordSubtitle}>{record.organization}</p><p>{record.description}</p><dl className={s.experienceMeta}><div><dt>Duration</dt><dd>{record.metric.toLowerCase()}</dd></div><div><dt>Location</dt><dd>{record.location}</dd></div><div><dt>Dates</dt><dd>{record.dates}</dd></div></dl></article>)}</div>
      </section>

      <MobileExpertise />
      <MobileProjects />
      <MobileGithub />
      <MobileCredentials />

      <section id="journey" className={s.section}>
        <SectionHeading label="Career journey">Looking ahead.<br /><em>Building toward it.</em></SectionHeading>
        <p className={s.sectionIntro}>The goals guiding my next chapter.</p>
        <ol className={s.timeline}>{timeline.map(node => <li key={node.year}><div className={s.timelineMarker} /><div className={s.timelineTop}><span>{node.year}</span>{node.logoSrc && <Image src={node.logoSrc} width={90} height={30} alt="" />}</div><h3>{node.role}</h3><p>{node.desc}</p></li>)}</ol>
      </section>

      <MobileContact />
    </main>
    <footer className={`${s.section} ${s.footer}`}>
      <a className={s.footerBrand} href="#hero"><Image src={identity.logo} width={40} height={40} alt="PB" />{identity.name}</a>
      <p>Made with code, motion &amp; care.</p>
      <nav aria-label="Social links" className={s.socials}><a href={identity.github} target="_blank" rel="noreferrer"><Github size={18} />GitHub</a><a href={identity.linkedin} target="_blank" rel="noreferrer"><Linkedin size={18} />LinkedIn</a><a href={identity.instagram} target="_blank" rel="noreferrer"><Instagram size={18} />Instagram</a><a href={`mailto:${identity.email}`}><Mail size={18} />Email</a></nav>
      <a className={s.resumeLink} href={identity.resume} download><Download size={17} /> Download résumé</a>
      <details className={s.details}><summary>Technology index</summary><ul className={s.tags}>{tickerItems.slice(0, -2).map(item => <li key={item}>{item}</li>)}</ul></details>
      <div className={s.footerBottom}><span>© 2026 · All systems imagined</span><a href="#hero">Back to top</a></div>
    </footer>
  </div>;
}
