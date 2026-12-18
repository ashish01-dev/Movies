/**
 * Instant navigation feedback: the layout (navbar/footer) renders
 * immediately while the route's data streams in, so clicks feel
 * responsive even on cold Worker isolates. Quiet shimmer only —
 * no spinners over content.
 */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="relative flex min-h-[100svh] flex-col justify-end pb-24">
        <div className="shell">
          <div className="h-[64px] w-[min(520px,80vw)] animate-pulse rounded-xl bg-white/[0.06] sm:h-[92px]" />
          <div className="mt-5 h-4 w-[min(420px,70vw)] animate-pulse rounded bg-white/[0.05]" />
          <div className="mt-4 flex gap-2.5">
            <div className="h-11 w-28 animate-pulse rounded-[10px] bg-white/[0.08]" />
            <div className="h-11 w-32 animate-pulse rounded-[10px] bg-white/[0.05]" />
            <div className="h-11 w-11 animate-pulse rounded-[10px] bg-white/[0.05]" />
          </div>
        </div>
      </div>
      <div className="shell pb-16">
        <div className="h-6 w-44 animate-pulse rounded bg-white/[0.06]" />
        <div className="mt-5 flex gap-3 overflow-hidden">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="w-[132px] shrink-0 sm:w-[164px] lg:w-[184px]">
              <div className="aspect-[2/3] animate-pulse rounded-md bg-white/[0.045] sm:rounded-lg" />
              <div className="mt-2 h-3.5 w-4/5 animate-pulse rounded bg-white/[0.05]" />
              <div className="mt-1.5 h-3 w-3/5 animate-pulse rounded bg-white/[0.04]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
