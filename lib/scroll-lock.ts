/**
 * Reference-counted body scroll lock.
 *
 * Multiple overlays can hold the lock at once (details modal → player is
 * the common hand-off). Each holder increments on mount and decrements on
 * cleanup; the page unlocks only when the last holder releases. This
 * prevents the classic race where one overlay restores a captured
 * "hidden" value after the other has already closed, leaving the page
 * permanently unscrollable.
 */
let locks = 0;
let previousOverflow = "";

export function lockScroll(): void {
  if (typeof document === "undefined") return;
  if (locks === 0) previousOverflow = document.body.style.overflow;
  locks += 1;
  document.body.style.overflow = "hidden";
}

export function unlockScroll(): void {
  if (typeof document === "undefined") return;
  locks = Math.max(0, locks - 1);
  if (locks === 0) document.body.style.overflow = previousOverflow;
}
