// Reference: https://web.dev/articles/prefers-reduced-motion
export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
