import { cn, initials } from "@/lib/format";

const palettes = [
  ["#d8a566", "#6e5230"],
  ["#8aa9c9", "#2c3d52"],
  ["#a8b48a", "#39412b"],
  ["#c99a8a", "#4a2f2a"],
  ["#a99ac9", "#372f4a"],
  ["#8fc2b8", "#223f3a"],
];

function paletteFor(name: string) {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) % palettes.length;
  }
  return palettes[hash] ?? palettes[0];
}

export function PersonAvatar({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const [light, dark] = paletteFor(name);

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-[10px] font-display font-semibold text-bone ring-1 ring-white/15",
        className,
      )}
      style={{
        background: `radial-gradient(120% 120% at 28% 18%, ${light}55, transparent 58%), linear-gradient(150deg, ${dark}ee, #0a0c11)`,
      }}
    >
      <span className="relative z-10">{initials(name)}</span>
      <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_60%_at_50%_120%,rgba(0,0,0,0.5),transparent)]" />
    </span>
  );
}
