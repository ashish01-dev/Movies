import type { Metadata } from "next";
import { SettingsClient } from "@/components/pages/settings-client";

export const metadata: Metadata = {
  title: "Settings",
  description: "Playback, appearance, home layout, subtitles and integrations — saved automatically on this device.",
};

export default function SettingsPage() {
  return (
    <main className="pb-24 pt-24 sm:pt-36">
      <SettingsClient />
    </main>
  );
}
