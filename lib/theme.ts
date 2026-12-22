// The theme's metals and stone, sampled from the God Emperor Doom reference.
// CSS and class names use the matching variables in app/globals.css (--gold,
// --gold-ink ...). Import these only where a real colour value is needed:
// canvas drawing and Framer Motion colour animations can't read a CSS variable.
export const GOLD = "#d09d4b";
export const GOLD_HI = "#f3cd75";
export const GOLD_LO = "#a87530";
/** Gold dark enough to read as text on marble (5.6:1). */
export const GOLD_INK = "#805823";
export const INK = "#14181c";
export const INK_SOFT = "#2b3036";
export const goldAlpha = (alpha: number) => `rgba(208, 157, 75, ${alpha})`;
export const inkAlpha = (alpha: number) => `rgba(43, 48, 54, ${alpha})`;
