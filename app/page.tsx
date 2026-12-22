"use client";
import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import { IntroPreloader } from "@/components/IntroPreloader";
const DesktopPortfolio = dynamic(() => import("@/components/desktop/DesktopPortfolio"));
const MobilePortfolio = dynamic(() => import("@/components/mobile/MobilePortfolio"));
const DesktopEffects = dynamic(() => import("@/components/desktop/DesktopEffects"));
const QUERY = "(min-width: 1200px)";
function subscribe(notify: () => void) {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}
const snapshot = () => window.matchMedia(QUERY).matches ? "desktop" : "mobile";
const serverSnapshot = () => "pending";
function Presentation() {
  // Server and first hydration agree. Only the selected presentation mounts.
  const experience = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  if (experience === "pending") return <div role="status" style={{ minHeight: "100svh", display: "grid", placeItems: "center", background: "#F8F6F2", color: "#1a1612" }}>Prajit Balaji - Loading portfolio</div>;
  return experience === "desktop" ? <><DesktopEffects /><DesktopPortfolio /></> : <MobilePortfolio />;
}
export default function Home() {
  // The intro sits beside the presentation, so it paints with the first HTML and
  // keeps playing uninterrupted while the presentation loads and mounts.
  return <><IntroPreloader /><Presentation /></>;
}
