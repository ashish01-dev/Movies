"use client";

import { useSettings } from "@/lib/settings";
import { cn } from "@/lib/format";

/** Blurs plot text while Spoiler Mode is on (Settings → Appearance). */
export function Spoiler({ children, className }: { children: React.ReactNode; className?: string }) {
  const settings = useSettings();
  return (
    <span className={cn(className, settings.spoilerMode && "select-none blur-[7px]")} aria-label={settings.spoilerMode ? "Spoiler hidden by Spoiler Mode" : undefined}>
      {children}
    </span>
  );
}
