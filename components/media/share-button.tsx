"use client";

import { Check, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "@/lib/toast";

export function ShareButton({ title }: { title: string; size?: "md" | "lg" | "xl" }) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Link copied", { description: title });
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // dismissed share sheet / clipboard unavailable
    }
  };

  return (
    <button
      type="button"
      onClick={() => void share()}
      aria-label={`Share ${title}`}
      className="grid h-11 w-11 place-items-center rounded-[10px] border border-white/30 bg-black/35 text-white backdrop-blur-md transition duration-200 hover:border-white/60 hover:bg-black/55 active:scale-95 sm:h-12 sm:w-12"
    >
      {copied ? <Check size={18} /> : <Share2 size={18} />}
    </button>
  );
}
