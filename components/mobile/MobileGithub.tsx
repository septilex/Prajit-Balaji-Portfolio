"use client";
import { useEffect, useRef, useState } from "react";
import { Code2 as Github } from "lucide-react";
import { getGithubContributions, type GithubData } from "@/lib/githubContributions";
import { identity } from "@/lib/portfolio";
import { SectionHeading } from "./MobileSectionHeading";
import s from "./mobile.module.css";

export function MobileGithub() {
  const root = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [year, setYear] = useState("2026");
  const [result, setResult] = useState<{ year: string; data: GithubData } | null>(null);
  const [selected, setSelected] = useState("");
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setNear(true); observer.disconnect(); } }, { rootMargin: "400px" });
    if (root.current) observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!near) return;
    let canceled = false;
    getGithubContributions("septilex", year).then(data => { if (!canceled) setResult({ year, data }); }).catch(() => { if (!canceled) setResult({ year, data: { days: [], total: "0" } }); });
    return () => { canceled = true; };
  }, [near, year]);
  const data = result?.year === year ? result.data : null;
  const months = Array.from({ length: 12 }, (_, i) => ({ label: new Date(2026, i, 1).toLocaleDateString("en", { month: "short" }), days: data?.days.filter(day => Number(day.date.slice(5, 7)) === i + 1) || [] }));
  return <section ref={root} id="github" className={s.section}>
    <SectionHeading label="GitHub activity">A habit of building.</SectionHeading>
    <div className={s.githubCard}>
      <div className={s.githubHeader}><a href={identity.github} target="_blank" rel="noreferrer"><Github size={20} /> septilex</a><label className={s.yearLabel}>Year<select aria-label="Contribution year" value={year} onChange={event => { setYear(event.target.value); setSelected(""); }}><option>2026</option><option>2025</option></select></label></div>
      <div className={s.githubContent} aria-busy={!data}>{!data ? <p role="status">Loading contributions…</p> : data.days.length === 0 ? <p role="status">Contributions are temporarily unavailable. Explore the latest activity on GitHub.</p> : <><p className={s.contributionTotal}><strong>{data.total}</strong> contributions in {year}</p><div className={s.monthGrid}>{months.map(month => <button key={month.label} className={s.month} aria-label={`Show ${month.label} ${year} contribution details`} onClick={() => setSelected(`${month.label} ${year}: ${month.days.filter(day => day.level > 0).length} active days. Select daily details below for individual contributions.`)}><span>{month.label}</span><span className={s.dayGrid}>{month.days.map(day => <i key={day.date} data-level={day.level} />)}</span></button>)}</div><p className={s.githubSelection} role="status">{selected || "Tap a month to explore activity."}</p><details className={s.details}><summary>Daily contribution details</summary><div className={s.dailyList}>{data.days.map(day => <p key={day.date}>{day.text || `${day.date}: activity level ${day.level}`}</p>)}</div></details></>}</div>
      <a className={s.secondary} href={identity.github} target="_blank" rel="noreferrer">Explore GitHub profile</a>
    </div>
  </section>;
}
