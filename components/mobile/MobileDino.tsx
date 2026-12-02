"use client";

import { DinoRunner } from "@/components/DinoRunner";
import s from "./mobile.module.css";

export function MobileDino() {
  return <DinoRunner inline className={s.dinoCanvas} />;
}
