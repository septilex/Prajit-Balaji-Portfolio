import { useEffect } from "react";

/** Tags each section with `data-offscreen` while it is away from the viewport, so its endless animations rest. */
export function useSectionActivity() {
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) target.toggleAttribute("data-offscreen", !isIntersecting);
    }, { rootMargin: "80px 0px" });
    document.querySelectorAll("main section").forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);
}
