// Touch scrub for StateLayer (Shifat 2026-12-22): drag a finger over
// hover rows/items (not buttons) and the same StateLayer moves with it; lift or leave
// restores (shrinks); a tap still opens; a drag never navigates;
// vertical scroll is never blocked (passive listeners, no
// preventDefault, touch-action stays pan-y/manipulation — when the
// browser takes the gesture for scrolling, pointercancel restores).

export const SCRUB_THRESHOLD_PX = 10;

export interface ScrubState {
  startX: number; startY: number; scrubbing: boolean;
}
export const beginScrub = (x: number, y: number): ScrubState =>
  ({ startX: x, startY: y, scrubbing: false });
/** Move: scrubbing once past threshold (either axis — rows scrub
 * vertically, button groups horizontally). */
export function moveScrub(s: ScrubState, x: number, y: number): ScrubState {
  if (s.scrubbing) return s;
  return Math.hypot(x - s.startX, y - s.startY) > SCRUB_THRESHOLD_PX
    ? { ...s, scrubbing: true } : s;
}
/** End: suppress the click only when it was a drag, never a tap. */
export const endScrubSuppressesClick = (s: ScrubState | null): boolean =>
  Boolean(s?.scrubbing);

let suppressClickUntil = 0;
let suppressorInstalled = false;
/** After a scrub-drag, swallow the synthetic click so drag never
 * navigates/opens. Tap (no scrub) is untouched. */
export function suppressNextClick(): void {
  suppressClickUntil = Date.now() + 350;
  if (suppressorInstalled || typeof window === "undefined") return;
  suppressorInstalled = true;
  window.addEventListener("click", (e) => {
    if (Date.now() <= suppressClickUntil) {
      suppressClickUntil = 0;
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
}
