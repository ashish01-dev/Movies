import type { Metadata } from "next";
import { AmbientBackdrop } from "@/components/layout/ambient-backdrop";
import { SettingsClient } from "@/components/pages/settings-client";

export const metadata: Metadata = {
  title: "Settings",
  description: "Playback, appearance, home layout, subtitles and integrations — saved automatically on this device.",
};

export default function SettingsPage() {
  return (
    <main className="relative pb-24 pt-24 sm:pt-36">
      <AmbientBackdrop src="/media/artwork/sintel-poster.jpg" dim />
      <div className="relative z-10">
        <SettingsClient />
      </div>
    </main>
  );
}
