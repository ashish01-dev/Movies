"use client";

import Link from "next/link";
import { ArrowRight, History, Search, Sparkles, WandSparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { ForYouBox } from "@/components/pages/for-you-box";
import { sweepTo, warmSweep } from "@/lib/sweep-nav";

const FEATURES = [
  {
    icon: WandSparkles,
    title: "For You finder",
    desc: "Answer a few quick questions about mood, genre and length. We check your watch history and star ratings, rephrase it into a plan, and hand-pick tonight's movie.",
    cta: "Start For You",
    action: "foryou" as const,
  },
  {
    icon: Search,
    title: "AI Search",
    desc: "Describe a plot or a half-remembered scene in your own words. Ariia interprets the description and matches it against every title we know.",
    cta: "Try AI Search",
    action: "search" as const,
  },
  {
    icon: History,
    title: "Tuned to your taste",
    desc: "Your watch history, My List and the ratings you leave quietly shape every recommendation — the more you watch and rate, the sharper tonight's picks get.",
    cta: "See your lists",
    action: "list" as const,
  },
];

export function AiHub({ titleCount, genreCount }: { titleCount: number; genreCount: number }) {
  const router = useRouter();

  const runAction = (action: (typeof FEATURES)[number]["action"], el: HTMLElement) => {
    if (action === "foryou") void sweepTo(el, () => router.push("/for-you"));
    else if (action === "search") void sweepTo(el, () => router.push("/search?mode=ai"));
    else router.push("/list");
  };

  return (
    <div className="shell">
      <div className="mx-auto max-w-[720px] pt-4 text-center">
        <span className="glass-surface inline-grid h-14 w-14 place-items-center rounded-[10px] text-sky-300">
          <Sparkles size={24} />
        </span>
        <h1 className="mt-5 text-[36px] font-medium tracking-tight text-white sm:text-[44px]">Meet Ariia</h1>
        <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-neutral-400">
          Two ways to find your next watch: describe it in your own words and let Ariia interpret it,
          or answer three quick questions and let Ariia read your history and ratings for you.
        </p>
        <p className="mt-3 text-[12px] font-medium uppercase tracking-[0.16em] text-neutral-500">
          {titleCount.toLocaleString()} titles · {genreCount} genres · refreshed hourly
        </p>
      </div>

      <ForYouBox className="mx-auto mt-10 max-w-[760px]" />

      <div className="mx-auto mt-8 grid max-w-[1100px] gap-3.5 sm:grid-cols-3">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <div
              key={feature.title}
              className="group flex flex-col rounded-xl border border-white/[0.08] bg-white/[0.03] p-5 transition duration-200 hover:border-white/[0.18] hover:bg-white/[0.05] sm:p-6"
            >
              <span className="glass-surface grid h-11 w-11 place-items-center rounded-[10px] text-sky-300">
                <Icon size={19} />
              </span>
              <h2 className="mt-4 text-[18px] font-medium text-white">{feature.title}</h2>
              <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-neutral-400">{feature.desc}</p>
              <button
                type="button"
                onClick={(e) => runAction(feature.action, e.currentTarget)}
                onMouseEnter={(e) => warmSweep(e.currentTarget)}
                className="mt-5 inline-flex h-10 w-fit items-center gap-2 rounded-[10px] bg-white px-5 text-[13.5px] font-semibold text-black transition hover:bg-white/85 active:scale-[0.98]"
              >
                {feature.cta} <ArrowRight size={14} />
              </button>
            </div>
          );
        })}
      </div>

      <p className="mx-auto mt-10 max-w-xl text-center text-[12.5px] leading-relaxed text-neutral-600">
        Everything runs on this device and our own servers — your history and ratings never leave your browser in this demo.
      </p>
    </div>
  );
}
