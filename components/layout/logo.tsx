import Link from "next/link";
import { Rocket } from "lucide-react";
import { cn } from "@/lib/format";

export function LogoMark({ className }: { className?: string }) {
  return <Rocket className={cn("fill-white text-white", className)} aria-hidden="true" />;
}

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="Amovies — home"
      className={cn("group inline-flex shrink-0 items-center gap-2", className)}
    >
      <Rocket
        size={24}
        className="fill-white text-white transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110"
        aria-hidden="true"
      />
      <span
        className={cn(
          "overflow-hidden whitespace-nowrap text-[19px] font-bold leading-none tracking-tight text-white transition-all duration-300 ease-out",
          compact ? "max-w-0 -translate-x-1 opacity-0" : "max-w-[120px] translate-x-0 opacity-100",
        )}
      >
        Amovies<span className="text-brass">.</span>
      </span>
    </Link>
  );
}
