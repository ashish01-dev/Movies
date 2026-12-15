import Link from "next/link";
import { Rocket } from "lucide-react";
import { cn } from "@/lib/format";

export function LogoMark({ className }: { className?: string }) {
  return <Rocket className={cn("fill-white text-white", className)} aria-hidden="true" />;
}

export function Logo({ className }: { className?: string }) {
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
      <span className="text-[19px] font-bold leading-none tracking-tight text-white">
        Amovies<span className="text-brass">.</span>
      </span>
    </Link>
  );
}
