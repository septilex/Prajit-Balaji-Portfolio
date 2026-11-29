"use client";
import { useState } from "react";
import { EXPERTISE_DATA } from "@/lib/portfolio";
import { AbstractTechIcon, getTechSubtitle } from "@/components/artwork/EngineeringIllustration";
import { SectionHeading } from "./MobileSectionHeading";
import s from "./mobile.module.css";

export function MobileExpertise() {
  const [active, setActive] = useState(0);
  const category = EXPERTISE_DATA[active];
  return <section id="stack" className={`${s.section} ${s.expertise}`}>
    <SectionHeading label="Expertise">Engineering,<br /><em>with imagination.</em></SectionHeading>
    <div className={s.categoryNav} role="tablist" aria-label="Expertise categories">{EXPERTISE_DATA.map((item, i) => <button key={item.title} id={`category-${i}`} role="tab" aria-selected={i === active} aria-controls="expertise-panel" tabIndex={i === active ? 0 : -1} onClick={() => setActive(i)} onKeyDown={event => { let next = i; if (event.key === "ArrowRight") next = (i + 1) % EXPERTISE_DATA.length; else if (event.key === "ArrowLeft") next = (i + EXPERTISE_DATA.length - 1) % EXPERTISE_DATA.length; else if (event.key === "Home") next = 0; else if (event.key === "End") next = EXPERTISE_DATA.length - 1; else return; event.preventDefault(); setActive(next); document.getElementById(`category-${next}`)?.focus(); }}>{item.title}</button>)}</div>
    <div id="expertise-panel" role="tabpanel" tabIndex={0} aria-labelledby={`category-${active}`}><p className={s.categoryDescription}>{category.description}</p><div className={s.skillGrid}>{category.skills.map(skill => <article key={`${active}-${skill}`} className={s.skill}><div className={s.skillArt} aria-hidden="true"><AbstractTechIcon skill={skill} isActive={false} animated={false} /></div><h3>{skill}</h3><p>{getTechSubtitle(skill)}</p></article>)}</div></div>
  </section>;
}
