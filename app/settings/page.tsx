import type { Metadata } from "next";
import { AmbientBackdrop } from "@/components/layout/ambient-backdrop";
import { SettingsClient } from "@/components/pages/settings-client";
import { getFilms } from "@/lib/server/catalog";
import { backdropOf } from "@/lib/ratings";

export const metadata: Metadata = {
  title: "Settings",
  description: "Playback, appearance, home layout, subtitles and integrations — saved automatically on this device.",
};

export default async function SettingsPage() {
  // Same backdrop recipe as the home screen: a blurred film artwork behind
  // the page with a dark veil, instead of a flat CSS gradient.
  const films = await getFilms().catch(() => []);
  const artFilm = films.find((film) => film.featured && film.backdrop) ?? films.find((film) => film.backdrop) ?? films[0];
  const art = artFilm ? backdropOf(artFilm) : undefined;

  return (
    <main className="relative pb-24 pt-24 sm:pt-36">
      {art ? (
        <AmbientBackdrop src={art} dim />
      ) : (
        <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <div className="ambient-art ambient-in" style={{ backgroundImage: "linear-gradient(135deg, #1b1f45 0%, #2a1b45 45%, #0b3440 100%)" }} />
          <div className="ambient-veil" />
        </div>
      )}
      <div className="relative z-10">
        <SettingsClient />
      </div>
    </main>
  );
}
