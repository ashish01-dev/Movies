import { getRatings, metaColor } from "@/lib/ratings";
import { cn } from "@/lib/format";
import type { Film } from "@/lib/types";

/**
 * ShuttleTV-style inline score row: tiny brand marks + scores separated by dots.
 * Only real, available scores are rendered — never a score borrowed from
 * another source. Plain text and spans only — no canvases, no blur.
 */
export function RatingChips({
  film,
  className,
  hideTmdbLabel = false,
}: {
  film: Film;
  className?: string;
  hideTmdbLabel?: boolean;
}) {
  const r = getRatings(film);
  const chips: React.ReactNode[] = [];

  if (r.tmdb !== undefined) {
    chips.push(
      <span key="tmdb" className="inline-flex items-center gap-1.5" title="Audience score">
        {!hideTmdbLabel ? <span className="rounded-[4px] bg-[#01b4e4] px-1 py-px text-[8px] font-black tracking-wide text-white">TMDB</span> : null}
        {r.tmdb.toFixed(1)}
        <span className="font-medium text-white/65">/10</span>
      </span>,
    );
  }
  if (r.imdb !== undefined) {
    chips.push(
      <span key="imdb" className="inline-flex items-center gap-1.5" title="IMDb rating">
        <span className="rounded-[4px] bg-[#f5c518] px-1 py-px text-[8px] font-black tracking-wide text-black">IMDb</span>
        {r.imdb.toFixed(1)}
        <span className="font-medium text-white/65">/10</span>
      </span>,
    );
  }
  if (r.rottenTomatoes !== undefined) {
    chips.push(
      <span key="rt" className="inline-flex items-center gap-1.5" title="Rotten Tomatoes Tomatometer">
        <span className="h-3.5 w-3.5 rounded-[10px] bg-[#fa320a] ring-2 ring-white/20" aria-hidden />
        {r.rottenTomatoes}%
      </span>,
    );
  }
  if (r.metacritic !== undefined) {
    chips.push(
      <span key="mc" className="inline-flex items-center gap-1.5" title="Metacritic Metascore">
        <span className="h-3 w-3 rounded-[4px]" style={{ backgroundColor: metaColor(r.metacritic) }} aria-hidden />
        {r.metacritic}
      </span>,
    );
  }

  if (chips.length === 0) return null;

  return (
    <span className={cn("inline-flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[13px] font-semibold text-white", className)}>
      {chips.map((chip, i) => (
        <span key={i} className="inline-flex items-center gap-2.5">
          {i > 0 ? <span aria-hidden className="text-white/35">•</span> : null}
          {chip}
        </span>
      ))}
    </span>
  );
}

/** The full score panel used on the movie page — only rows with a real score. */
export function RatingsPanel({ film, hideTmdbLabel = false }: { film: Film; hideTmdbLabel?: boolean }) {
  const r = getRatings(film);
  const rows: Array<{ label: string; detail: string; value: string; suffix: string; dot: string }> = [];

  if (r.imdb !== undefined) {
    rows.push({
      label: "IMDb",
      detail: r.imdbVotes ? `${r.imdbVotes} votes` : "Audience score",
      value: r.imdb.toFixed(1),
      suffix: "/10",
      dot: "#f5c518",
    });
  }
  if (r.rottenTomatoes !== undefined) {
    rows.push({
      label: "Rotten Tomatoes",
      detail: "Critics score · Tomatometer",
      value: String(r.rottenTomatoes),
      suffix: "%",
      dot: "#fa320a",
    });
  }
  if (r.metacritic !== undefined) {
    rows.push({
      label: "Metacritic",
      detail: r.metacritic >= 75 ? "Generally favourable" : r.metacritic >= 50 ? "Mixed or average" : "Generally unfavourable",
      value: String(r.metacritic),
      suffix: "/100",
      dot: metaColor(r.metacritic),
    });
  }
  if (r.tmdb !== undefined) {
    rows.push({
      label: hideTmdbLabel ? "Audience" : "TMDB",
      detail: "User score",
      value: r.tmdb.toFixed(1),
      suffix: "/10",
      dot: "#01b4e4",
    });
  }

  if (rows.length === 0) return null;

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
