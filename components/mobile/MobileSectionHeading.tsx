import type { ReactNode } from "react";
import s from "./mobile.module.css";

export function SectionHeading({ label, children }: { label: string; children: ReactNode }) {
  return <header className={s.sectionHeading}><p className={s.eyebrow}>{label}</p><h2>{children}</h2></header>;
}
