"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import { identity } from "@/lib/portfolio";
import { MobileDialog } from "./MobileDialog";
import s from "./mobile.module.css";

const links = [["projects", "Selected work"], ["about", "About me"], ["education", "Education"], ["experience", "Experience"], ["stack", "Expertise"], ["github", "GitHub activity"], ["credentials", "Certifications"], ["journey", "Career journey"], ["contact", "Let’s talk"]];
export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return <>
    <a className={s.skipLink} href="#mobile-main">Skip to content</a>
    <header className={s.topbar}>
      <a className={s.brand} href="#hero" aria-label="Prajit Balaji, home"><Image src={identity.logo} width={38} height={38} alt="" /><span>PRAJIT BALAJI</span></a>
      <button ref={trigger} className={s.menuButton} onClick={() => setOpen(true)} aria-label="Open navigation" aria-expanded={open} aria-controls="mobile-navigation"><Menu size={23} /></button>
    </header>
    <MobileDialog open={open} onClose={() => setOpen(false)} label="Explore the portfolio" id="mobile-navigation" className={s.menuDialog}>
      <div className={s.dialogHeader}><span className={s.eyebrow}>Explore the portfolio</span><button className={s.iconButton} onClick={() => setOpen(false)} aria-label="Close navigation"><X /></button></div>
      <nav aria-label="Main navigation" className={s.menuLinks}>{links.map(([id, label]) => <a key={id} href={`#${id}`} onClick={event => { event.preventDefault(); setOpen(false); requestAnimationFrame(() => { history.pushState(null, "", `#${id}`); const target = document.getElementById(id); target?.scrollIntoView(); target?.setAttribute("tabindex", "-1"); target?.focus({ preventScroll: true }); }); }}>{label}</a>)}</nav>
      <a className={s.primary} href={identity.resume} download>Download résumé</a>
    </MobileDialog>
  </>;
}
