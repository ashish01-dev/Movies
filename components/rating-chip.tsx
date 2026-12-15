import { getRatings, metaColor } from "@/lib/ratings";
import { cn } from "@/lib/format";
import type { Film } from "@/lib/types";

/**
 * ShuttleTV-style inline score row: tiny brand marks + scores separated by dots.
 * Plain text and spans only — no canvases, no blur — so heroes stay at 60fps.
 */
export function RatingChips({
  film,
  className,
}: {
  film: Film;
  className?: string;
}) {
  const r = getRatings(film);
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[13px] font-semibold text-white", className)}>
      <span className="inline-flex items-center gap-1.5" title="User score from our servers">
        <span className="rounded-[4px] bg-[#01b4e4] px-1 py-px text-[8px] font-black tracking-wide text-white">USER</span>
        {r.tmdb.toFixed(1)}
        <span className="font-medium text-white/50">/10</span>
      </span>
      <span aria-hidden className="text-white/35">•</span>
      <span className="inline-flex items-center gap-1.5" title="IMDb rating">
        <span className="rounded-[4px] bg-[#f5c518] px-1 py-px text-[8px] font-black tracking-wide text-black">IMDb</span>
        {r.imdb.toFixed(1)}
        <span className="font-medium text-white/50">/10</span>
      </span>
      <span aria-hidden className="text-white/35">•</span>
      <span className="inline-flex items-center gap-1.5" title="Rotten Tomatoes critics score">
        <span className="h-3.5 w-3.5 rounded-[10px] bg-[#fa320a] ring-2 ring-white/20" aria-hidden />
        {r.rottenTomatoes}%
      </span>
      <span aria-hidden className="text-white/35">•</span>
      <span className="inline-flex items-center gap-1.5" title="Metacritic score">
        <span className="h-3 w-3 rounded-[4px]" style={{ backgroundColor: metaColor(r.metacritic) }} aria-hidden />
        {r.metacritic}
      </span>
    </span>
  );
}

/** The full four-score panel used on the movie page. */
export function RatingsPanel({ film }: { film: Film }) {
  const r = getRatings(film);
  const rows = [
    {
      label: "IMDb",
      detail: r.imdbVotes && r.imdbVotes !== "—" ? `${r.imdbVotes} votes` : "Audience score",
      value: r.imdb.toFixed(1),
      suffix: "/10",
      pct: Math.min(100, (r.imdb / 10) * 100),
      dot: "#f5c518",
    },
    {
      label: "Rotten Tomatoes",
      detail: "Critics score",
      value: String(r.rottenTomatoes),
      suffix: "%",
      pct: r.rottenTomatoes,
      dot: "#fa320a",
    },
    {
      label: "Metacritic",
      detail: r.metacritic >= 75 ? "Generally favourable" : r.metacritic >= 50 ? "Mixed or average" : "Generally unfavourable",
      value: String(r.metacritic),
      suffix: "/100",
      pct: r.metacritic,
      dot: metaColor(r.metacritic),
    },
    {
      label: "User Score",
      detail: "From our servers",
      value: r.tmdb.toFixed(1),
      suffix: "/10",
      pct: Math.min(100, (r.tmdb / 10) * 100),
      dot: "#01b4e4",
    },
  ];

  return (
    <div className="divide-y divide-white/[0.07]">
      {rows.map((row) => (
        <div key={row.label} className="flex items-baseline justify-between gap-4 py-3">
          <div>
            <p className="flex items-center gap-2 text-[13px] font-medium text-white">
              <span className="h-1.5 w-1.5 shrink-0 rounded-[10px]" style={{ backgroundColor: row.dot }} aria-hidden />
              {row.label}
            </p>
            <p className="mt-0.5 pl-3.5 text-[11.5px] text-neutral-500">{row.detail}</p>
          </div>
          <p className="shrink-0 text-[19px] font-semibold leading-none text-white tabular-nums">
            {row.value}
            <span className="ml-1 text-[11.5px] font-normal text-neutral-500">{row.suffix}</span>
          </p>
        </div>
      ))}
    </div>
  );
}
