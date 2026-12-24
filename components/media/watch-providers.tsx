import Image from "next/image";
import { ExternalLink, Tv } from "lucide-react";
import type { Film, WatchProviderRef } from "@/lib/types";

function ProviderChip({ provider, href }: { provider: WatchProviderRef; href?: string }) {
  const body = (
    <>
      {provider.logo ? (
        <Image
          src={provider.logo}
          alt=""
          width={26}
          height={26}
          sizes="26px"
          className="h-[26px] w-[26px] rounded-[7px] object-cover"
        />
      ) : (
        <span className="grid h-[26px] w-[26px] place-items-center rounded-[7px] bg-white/10 text-[11px] font-bold text-white/80">
          {provider.name.slice(0, 1)}
        </span>
      )}
      {provider.name}
    </>
  );
  const base =
    "inline-flex items-center gap-2 rounded-[10px] border border-white/10 bg-white/[0.04] py-1.5 pl-1.5 pr-3 text-[12.5px] font-medium text-white/90";
  // Only real links get hover styling and link behaviour; plain chips stay quiet.
  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        aria-label={`${provider.name} — watch offers on JustWatch`}
        className={`${base} transition duration-200 hover:border-white/25 hover:bg-white/[0.08]`}
      >
        {body}
      </a>
    );
  }
  return <span className={base}>{body}</span>;
}

function ProviderGroup({ label, list, link }: { label: string; list?: WatchProviderRef[]; link?: string }) {
  if (!list || list.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-[74px] shrink-0 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-neutral-400">
        {label}
      </span>
      {list.map((provider) => (
        <ProviderChip key={`${label}-${provider.id}`} provider={provider} href={link} />
      ))}
    </div>
  );
}

/**
 * "Where to watch" block from TMDB watch/providers: subscription/free/ads
 * offers first, rent/buy beneath, with TMDB's JustWatch link.
 */
export function WatchProviders({
  film,
  className,
  compact = false,
}: {
  film: Film;
  className?: string;
  compact?: boolean;
}) {
  const p = film.providers;
  if (!p) return null;
  const hasOffers =
    (p.flatrate?.length ?? 0) > 0 ||
    (p.free?.length ?? 0) > 0 ||
    (p.ads?.length ?? 0) > 0 ||
    (p.rent?.length ?? 0) > 0 ||
    (p.buy?.length ?? 0) > 0;
  if (!hasOffers) return null;

  return (
    <section className={className} aria-label={`Where to watch ${film.title}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="inline-flex items-center gap-2 text-[15px] font-semibold text-white sm:text-[16px]">
          <Tv size={15} className="text-sky-300" aria-hidden />
          Where to watch
          <span className="text-[11.5px] font-medium text-neutral-500">
            {p.region ? `· ${p.region}` : ""}
          </span>
        </h3>
        {p.link ? (
          <a
            href={p.link}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[12px] font-medium text-white/70 underline-offset-4 transition hover:text-white hover:underline"
          >
            More offers <ExternalLink size={12} />
          </a>
        ) : null}
      </div>
      <div className={compact ? "mt-3 space-y-2.5" : "mt-4 space-y-3"}>
        <ProviderGroup label="Stream" list={p.flatrate} link={p.link} />
        <ProviderGroup label="Free" list={p.free} link={p.link} />
        <ProviderGroup label="With ads" list={p.ads} link={p.link} />
        {!compact ? (
          <>
            <ProviderGroup label="Rent" list={p.rent} link={p.link} />
            <ProviderGroup label="Buy" list={p.buy} link={p.link} />
          </>
        ) : p.rent || p.buy ? (
          <details className="group text-[12px] text-neutral-400">
            <summary className="cursor-pointer select-none text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-400 transition hover:text-neutral-200">
              Rent or buy
            </summary>
            <div className="mt-2.5 space-y-2">
              <ProviderGroup label="Rent" list={p.rent} link={p.link} />
              <ProviderGroup label="Buy" list={p.buy} link={p.link} />
            </div>
          </details>
        ) : null}
      </div>
    </section>
  );
}
