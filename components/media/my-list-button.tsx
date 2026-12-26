"use client";

import { Check, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useMyList } from "@/components/auth/my-list-provider";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/format";

/** Shuttle-style list buttons: frosted pill, or circular (+) icon variant. */
export function MyListButton({
  slug,
  title,
  iconOnly = false,
}: {
  slug: string;
  title: string;
  iconOnly?: boolean;
  size?: "md" | "lg" | "xl";
}) {
  const { has, toggle, hydrated } = useMyList();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const active = mounted && hydrated && has(slug);

  const onToggle = () => {
    toggle(slug);
    toast(active ? "Removed from My List" : "Added to My List", { description: title });
  };

  if (iconOnly) {
    return (
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={active}
        aria-label={active ? `Remove ${title} from your list` : `Add ${title} to your list`}
        title={active ? "In My List" : "Add to My List"}
        className={cn(
          "group grid h-11 w-11 place-items-center rounded-full border backdrop-blur-xl backdrop-saturate-150 transition duration-200 active:scale-95 sm:h-12 sm:w-12",
          active
            ? "border-white bg-white text-black"
            : "border-white/20 bg-black/25 text-white hover:border-white/45 hover:bg-black/40",
        )}
      >
        {active ? (
          <Check size={19} strokeWidth={2.5} className="transition-transform duration-200 group-active:scale-75" />
        ) : (
          <Plus size={19} strokeWidth={2.5} className="transition-transform duration-200 group-active:scale-75" />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={active}
      aria-label={active ? `Remove ${title} from your list` : `Add ${title} to your list`}
      className={cn(
        "inline-flex h-11 items-center gap-2 rounded-[10px] border px-4 text-[14px] font-semibold backdrop-blur-xl backdrop-saturate-150 transition duration-200 active:scale-[0.98] sm:h-12 sm:px-6 sm:text-[15px]",
        active
          ? "border-white bg-white text-black"
          : "border-white/20 bg-black/25 text-white hover:border-white/45 hover:bg-black/40",
      )}
    >
      {active ? <Check size={17} strokeWidth={2.5} /> : <Plus size={17} strokeWidth={2.5} />}
      {active ? "In My List" : "My List"}
    </button>
  );
}
