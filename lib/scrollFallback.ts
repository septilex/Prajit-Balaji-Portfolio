/** Scroll-linked motion for browsers without CSS scroll timelines. Returns a cleanup. */
export function scrollFallback(update: () => void): () => void {
  if (CSS.supports("animation-timeline: scroll()")) return () => {};
  let raf = 0;
  const onScroll = () => { raf ||= requestAnimationFrame(() => { raf = 0; update(); }); };
  update();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
  };
}
