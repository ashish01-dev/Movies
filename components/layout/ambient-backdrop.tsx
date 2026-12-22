/**
 * Fixed ambient backdrop: a tiny, heavily blurred copy of the current
 * artwork scaled past the viewport and kept behind the page content.
 * As the hero scrolls away this gradient stays put — the 7movies-style
 * glow that makes every row sit on the film's colour palette instead of
 * flat black.
 */
function smallArtwork(src: string): string {
  if (src.includes("image.tmdb.org/t/p/")) {
    return src.replace(/\/t\/p\/(original|w1280|w780|w500|w342)\//, "/t/p/w300/");
  }
  return src;
}

export function AmbientBackdrop({ src, dim = false }: { src?: string; dim?: boolean }) {
  if (!src) return null;
  const art = smallArtwork(src);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div key={art} className="ambient-art ambient-in" style={{ backgroundImage: `url("${art}")` }} />
      <div className={dim ? "ambient-veil ambient-veil-dim" : "ambient-veil"} />
    </div>
  );
}
