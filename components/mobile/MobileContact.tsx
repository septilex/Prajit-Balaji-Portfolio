"use client";
import { useRef, useState, type FormEvent } from "react";
import { Mail, CheckCircle2, Download } from "lucide-react";
import { identity } from "@/lib/portfolio";
import { sendContactInquiry } from "@/lib/contact";
import { SectionHeading } from "./MobileSectionHeading";
import s from "./mobile.module.css";

type Fields = { name: string; email: string; message: string };
export function MobileContact() {
  const [fields, setFields] = useState<Fields>({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState<Partial<Fields>>({});
  const [state, setState] = useState<"idle" | "sending" | "success">("idle");
  const [failure, setFailure] = useState("");
  const form = useRef<HTMLFormElement>(null);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (state === "sending") return;
    const next: Partial<Fields> = {};
    if (!fields.name.trim()) next.name = "Please enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) next.email = "Please enter a valid email address.";
    if (!fields.message.trim()) next.message = "Tell me a little about your project.";
    setErrors(next); setFailure("");
    if (Object.keys(next).length) { requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus()); return; }
    setState("sending");
    try { await sendContactInquiry(fields); setState("success"); }
    catch (error) { setState("idle"); setFailure(error instanceof Error ? error.message : "Unable to send. Please try again or email me directly."); }
  }
  return <section id="contact" className={`${s.section} ${s.contact}`}>
    <div><SectionHeading label="Open for work">Let’s build<br /><em>something great.</em></SectionHeading><p className={s.sectionIntro}>Have an ambitious vision or project in mind? Tell me about it.</p><a className={s.emailLink} href={`mailto:${identity.email}`}><Mail size={19} />{identity.email}</a><a className={s.resumeLink} href={identity.resume} download><Download size={17} /> Download résumé</a></div>
    <div>{state === "success" ? <div className={s.success} role="status"><CheckCircle2 size={32} /><h3>Message sent.</h3><p>Thanks for reaching out. I’ll get back to you soon.</p><button className={s.secondary} onClick={() => { setFields({ name: "", email: "", message: "" }); setState("idle"); }}>Send another message</button></div> : <form ref={form} className={s.form} onSubmit={submit} noValidate aria-busy={state === "sending"}>
      {(["name", "email", "message"] as const).map(key => <div key={key}><label htmlFor={`mobile-${key}`}>{key === "message" ? "Your project" : key === "email" ? "Email address" : "Your name"}<span>Required</span></label>{key === "message" ? <textarea id={`mobile-${key}`} name={key} rows={5} required maxLength={5000} value={fields[key]} onChange={event => setFields({ ...fields, [key]: event.target.value })} aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `${key}-error` : undefined} disabled={state === "sending"} placeholder="What would you like to build?" /> : <input id={`mobile-${key}`} name={key} type={key === "email" ? "email" : "text"} inputMode={key === "email" ? "email" : "text"} autoComplete={key} required maxLength={key === "email" ? 254 : 120} value={fields[key]} onChange={event => setFields({ ...fields, [key]: event.target.value })} aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `${key}-error` : undefined} disabled={state === "sending"} placeholder={key === "email" ? "you@example.com" : "Your name"} />}{errors[key] && <p id={`${key}-error`} className={s.error}>{errors[key]}</p>}</div>)}
      {failure && <p className={s.error} role="alert">{failure}</p>}
      <button className={s.primary} type="submit" disabled={state === "sending"}>{state === "sending" ? "Sending message…" : "Send message"}</button>
      <p className={s.formNote} role="status">{state === "sending" ? "Your message is being sent. Please wait." : "Prefer email? You can always reach me directly."}</p>
    </form>}</div>
  </section>;
}
