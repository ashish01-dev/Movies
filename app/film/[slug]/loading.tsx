/**
 * Detail-page skeleton: mirrors the 7movies-style hero + info card so a
 * cold TMDB title streams in place instead of showing the generic loader.
 */
export default function FilmLoading() {
  return (
    <div aria-busy="true" aria-label="Loading title" className="relative min-h-[100svh] overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-white/[0.05] via-black to-black" />
      <div className="relative flex min-h-[100svh] items-end">
        <div className="shell w-full pb-10 sm:pb-16">
          <div className="h-4 w-24 animate-pulse rounded bg-white/[0.06]" />
          <div className="mt-4 h-[72px] w-[min(420px,68vw)] animate-pulse rounded-xl bg-white/[0.08] sm:h-[110px]" />
          <div className="mt-5 flex flex-wrap gap-2.5">
            <div className="h-4 w-14 animate-pulse rounded bg-white/[0.06]" />
            <div className="h-4 w-20 animate-pulse rounded bg-white/[0.06]" />
            <div className="h-4 w-16 animate-pulse rounded bg-white/[0.06]" />
          </div>
          <div className="mt-4 h-4 w-[min(460px,82vw)] animate-pulse rounded bg-white/[0.05]" />
          <div className="mt-7 flex gap-2.5">
            <div className="h-11 w-28 animate-pulse rounded-[10px] bg-white/[0.1] sm:h-12 sm:w-32" />
            <div className="h-11 w-28 animate-pulse rounded-[10px] bg-white/[0.06] sm:h-12" />
            <div className="h-11 w-11 animate-pulse rounded-[10px] bg-white/[0.06] sm:h-12 sm:w-12" />
          </div>
        </div>
      </div>
      <div className="shell relative mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-3">
          <div className="h-4 w-full max-w-2xl animate-pulse rounded bg-white/[0.05]" />
          <div className="h-4 w-11/12 max-w-xl animate-pulse rounded bg-white/[0.05]" />
          <div className="h-4 w-3/4 max-w-lg animate-pulse rounded bg-white/[0.05]" />
        </div>
        <div className="h-36 animate-pulse rounded-xl border border-white/[0.06] bg-white/[0.03]" />
      </div>
    </div>
  );
}
