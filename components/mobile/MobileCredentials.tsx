"use client";
import { useState } from "react";
import Image from "next/image";
import { CheckCircle2, X, ZoomIn } from "lucide-react";
import { CREDENTIALS, type Credential } from "@/lib/portfolio";
import { SectionHeading } from "./MobileSectionHeading";
import { MobileDialog } from "./MobileDialog";
import s from "./mobile.module.css";

export function MobileCredentials() {
  const [preview, setPreview] = useState<Credential | null>(null);
  const [zoomed, setZoomed] = useState(false);
  return <section id="credentials" className={s.section}>
    <SectionHeading label="Certifications">Learning that<br /><em>goes deeper.</em></SectionHeading>
    <div className={s.credentials}>{CREDENTIALS.map(credential => <article className={s.credential} key={credential.id}>
      <button className={s.certificatePreview} onClick={() => { setZoomed(false); setPreview(credential); }} aria-label={`Enlarge ${credential.title}`}><Image src={credential.imageSrc} alt={credential.title} width={720} height={510} sizes="(min-width: 700px) 43vw, 90vw" /><span><ZoomIn size={16} /> View certificate</span></button>
      <div className={s.credentialBody}><p className={s.verified}><CheckCircle2 size={15} /> Verified credential</p><h3>{credential.title}</h3><p className={s.issuer}>{credential.issuer}</p><p className={s.meta}>{credential.date}</p><p>{credential.description}</p><ul className={s.tags}>{credential.skills.map(skill => <li key={skill}>{skill}</li>)}</ul>{credential.verifyUrl && <a className={s.secondary} href={credential.verifyUrl} target="_blank" rel="noreferrer">Verify credential</a>}</div>
    </article>)}</div>
    <MobileDialog open={!!preview} onClose={() => setPreview(null)} label={preview?.title || "Certificate preview"} className={s.previewDialog}>
      {preview && <><div className={s.dialogHeader}><h3>{preview.title}</h3><button className={s.iconButton} onClick={() => setPreview(null)} aria-label="Close certificate preview"><X /></button></div><div className={s.certificateZoom} tabIndex={zoomed ? 0 : undefined} aria-label={zoomed ? "Enlarged certificate; scroll to explore" : undefined}><Image src={preview.imageSrc} alt={preview.title} width={1400} height={1000} sizes={zoomed ? "1000px" : "95vw"} className={s.enlargedCertificate} style={zoomed ? { width: 1000, maxWidth: "none" } : undefined} /></div><div className={s.actions}><button className={s.secondary} onClick={() => setZoomed(!zoomed)} aria-pressed={zoomed}>{zoomed ? "Fit to screen" : "Zoom in"}</button><a className={s.secondary} href={preview.imageSrc} target="_blank" rel="noreferrer">Open original</a></div><p className={s.zoomHint} role="status">{zoomed ? "Swipe or scroll the image to explore the details." : "Zoom in to read the certificate."}</p></>}
    </MobileDialog>
  </section>;
}
