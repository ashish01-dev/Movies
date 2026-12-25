export default function FilmLoading() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#070809] pb-24" aria-busy="true" aria-label="Loading title">
      <section className="relative flex h-[min(90svh,900px)] min-h-[560px] items-end overflow-hidden">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(70%_65%_at_72%_28%,rgba(78,112,146,0.22),transparent_62%),linear-gradient(115deg,#11151c,#08090b_70%)]" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#070809] via-black/20 to-black/35" />
        <div className="shell relative z-10 w-full pb-16 pt-32">
          <div className="skeleton h-3 w-28 rounded" />
          <div className="skeleton mt-5 h-16 w-[min(460px,75vw)] rounded-xl sm:h-24" />
          <div className="mt-5 flex gap-3">
            <div className="skeleton h-4 w-14 rounded" />
            <div className="skeleton h-4 w-20 rounded" />
            <div className="skeleton h-4 w-16 rounded" />
          </div>
          <div className="skeleton mt-4 h-4 w-[min(520px,85vw)] rounded" />
          <div className="skeleton mt-2 h-4 w-[min(440px,75vw)] rounded" />
          <div className="mt-6 flex gap-2.5">
            <div className="skeleton h-11 w-28 rounded-full" />
            <div className="skeleton h-11 w-11 rounded-full" />
            <div className="skeleton h-11 w-11 rounded-full" />
          </div>
        </div>
      </section>
      <div className="shell -mt-2">
        <div className="skeleton h-24 rounded-2xl" />
        <div className="mt-10 grid gap-3 sm:grid-cols-3">
          <div className="skeleton h-28 rounded-2xl" />
          <div className="skeleton h-28 rounded-2xl" />
          <div className="skeleton h-28 rounded-2xl" />
        </div>
      </div>
    </main>
  );
}
