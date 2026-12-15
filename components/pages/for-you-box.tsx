"use client";

import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { sweepTo, warmSweep } from "@/lib/sweep-nav";
import { cn } from "@/lib/format";

const QUICK_PICKS = ["dark crime, slow burn", "a heist with a twist", "something sad and beautiful", "feel-good family night", "space survival epics"];

/**
 * "For You" prompt box (Discover + AI hub): describe what you feel like
 * watching in your own words, press the button, and the Liquid Glass
 * sweep carries you into the immersive finder page.
 */
export function ForYouBox({ className }: { className?: string }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [going, setGoing] = useState(false);

  const launch = (el: HTMLElement, value: string) => {
    if (going) return;
    setGoing(true);
    const q = value.trim();
    const href = q ? `/for-you?q=${encodeURIComponent(q)}` : "/for-you";
    void sweepTo(el, () => router.push(href));
  };

  return (
    <div
      className={cn(
        "fade-up relative overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 sm:p-6",
        className,
      )}
    >
        <div className="flex items-center gap-2.5">
          <span className="glass-surface grid h-9 w-9 place-items-center rounded-[10px] text-sky-300">
            <Sparkles size={16} />
          </span>
          <h2 className="text-[19px] font-medium tracking-tight text-white">Let Ariia find your next watch</h2>
        </div>
        <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-neutral-400">
          Describe a plot, a mood, or just “something like…” — we&rsquo;ll read your watch history and ratings,
          rephrase it into a plan, and hand-pick tonight&rsquo;s movie.
        </p>

        <form
          className="mt-4 flex flex-col gap-2.5 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            const btn = e.currentTarget.querySelector<HTMLButtonElement>("button[type='submit']");
            if (btn) launch(btn, text);
          }}
        >
          <label className="relative flex-1">
            <span className="sr-only">Describe what you feel like watching</span>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="a heist where the thief grows a conscience…"
              className="h-12 w-full rounded-[10px] border border-white/12 bg-black/40 pl-5 pr-4 text-[14px] text-white placeholder:text-neutral-500 outline-none backdrop-blur-md transition focus:border-white/35"
            />
          </label>
          <button
            type="submit"
            disabled={going}
            onMouseEnter={(e) => warmSweep(e.currentTarget)}
            onFocus={(e) => warmSweep(e.currentTarget)}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-[10px] bg-white px-6 text-[14px] font-semibold text-black transition duration-200 hover:bg-white/85 active:scale-[0.98] disabled:opacity-60"
          >
            <Sparkles size={16} />
            {going ? "Opening…" : "Let Ariia find it"}
          </button>
        </form>

        <div className="mt-3.5 flex flex-wrap gap-2">
          {QUICK_PICKS.map((pick) => (
            <button
              key={pick}
              type="button"
              onClick={(e) => launch(e.currentTarget, pick)}
              onMouseEnter={(e) => warmSweep(e.currentTarget)}
              className="rounded-[10px] border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[12.5px] font-medium text-neutral-300 transition duration-200 hover:border-white/30 hover:text-white active:scale-[0.97]"
            >
              {pick}
            </button>
          ))}
        </div>
    </div>
  );
}
