export default function Loading() {
  return (
    <main className="min-h-[70vh] pb-24 pt-28" aria-busy="true" aria-label="Loading page">
      <div className="shell">
        <div className="skeleton h-8 w-44 rounded-lg" />
        <div className="skeleton mt-3 h-4 w-[min(520px,80vw)] rounded" />
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, index) => (
            <div key={index}>
              <div className="skeleton aspect-[2/3] rounded-lg" />
              <div className="skeleton mt-2.5 h-3.5 w-3/4 rounded" />
              <div className="skeleton mt-1.5 h-3 w-1/2 rounded" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
