import type { Metadata } from "next";
import { SettingsClient } from "@/components/pages/settings-client";

export const metadata: Metadata = {
  title: "Settings",
  description: "Playback, appearance, home layout, subtitles and integrations — saved automatically on this device.",
};

export default function SettingsPage() {
  return (
    <main className="relative pb-24 pt-24 sm:pt-36">
      {/* Fixed ambient gradient glow, same recipe as the hero backdrop. */}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="ambient-art ambient-in"
          style={{ backgroundImage: "linear-gradient(135deg, #312e81 0%, #4c1d95 42%, #0e7490 100%)" }}
        />
        <div className="ambient-veil" />
      </div>
      <div className="relative z-10">
        <SettingsClient />
      </div>
    </main>
  );
}
