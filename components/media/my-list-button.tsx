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
          "grid h-12 w-12 place-items-center rounded-[10px] border backdrop-blur-md transition duration-200 active:scale-95",
          active
            ? "border-white bg-white text-black"
            : "border-white/30 bg-black/35 text-white hover:border-white/60 hover:bg-black/55",
        )}
      >
        {active ? <Check size={19} strokeWidth={2.5} /> : <Plus size={19} strokeWidth={2.5} />}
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
        "inline-flex h-12 items-center gap-2 rounded-[10px] border px-6 text-[15px] font-semibold backdrop-blur-md transition duration-200 active:scale-[0.98]",
        active
          ? "border-white bg-white text-black"
          : "border-white/30 bg-black/35 text-white hover:border-white/60 hover:bg-black/55",
      )}
    >
      {active ? <Check size={17} strokeWidth={2.5} /> : <Plus size={17} strokeWidth={2.5} />}
      {active ? "In My List" : "My List"}
    </button>
  );
}
