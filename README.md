# Amovies — movies & series (ShuttleTV-style UI, liquid-glass moments)

A cinematic streaming front-end: Next.js 16 + React 19 + Tailwind CSS v4, Geist type,
pure-black canvas. The layout follows ShuttleTV A–Z (pill nav, poster rows, title modal,
sign-in popup, Discover, Search, My Lists, Settings); your liquid-glass components remain
for the signature moments — the profile menu that grows out of the avatar, the sign-in
dialog shell, and the trailer dialog (all lazy-loaded so the WebGL engine never ships
in the initial bundle).

Demo catalog: 42 titles — blockbusters, prestige series, and seven Blender open-cinema
shorts (which really stream). Every title shows IMDb, Rotten Tomatoes, Metacritic and
TMDB scores, cast & crew, reviews and recommendations.

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build
```

## Pages

| Route | What it is |
| --- | --- |
| `/` | Hero (Play / More info / +, segment indicators, next slide pre-mounted), Continue Watching, Trending, Top 10, Trending series, Upcoming seasons, Certified fresh, Popular, My List, Open Cinema — reorder/hide in Settings → Home Layout |
| `/movies` · `/series` | Filtered hero + genre pills + rows per kind |
| `/discover` | Movies/Series/Collections tabs, Surprise me, filter pills (genre, provider, sort, years, country, rating, length), genre collage tiles, poster-fan collection cards |
| `/search` | “What would you like to watch?” — Titles / People / AI Search (mood keywords) tabs. `Ctrl/Cmd-K` navigates here |
| `/list` | My Lists: Watchlist / Folders / History / Discover underline tabs with Shuttle empty states |
| `/settings` | Account card + Playback / Appearance / Home Layout / Subtitles / Integrations / Reset. Seek time, auto-next, reduce-motion and notifications actually drive the player/header |
| `/film/[slug]` | Full title page: scores, cast portraits, crew, reviews, FAQ, More Like This |
| `/watch/[slug]` | Player shell: auto-hiding chrome, CSS scrubbers, resume progress, Up Next |

Clicking any poster opens the **Media Details modal** (Shuttle-style): backdrop hero,
Play/Trailer/+/Download, overview, portrait cast row, collection timeline, More like this.

Header: frosted pill nav (Home/Movies/Series/Discover/List), bell popover
(“New Episodes”), settings + discord icons, profile avatar, and a mobile bottom tab bar.

## Sign-in popup

ShuttleTV's design inside the glass dialog: tilted poster-collage header, logo row,
white pill tabs (Sign in / Create account), username-first forms with eye-toggle password,
Forgot password? → recovery-key reset view, signup benefits + recovery-key info box and a
generated `XXXXX-XXXXX-XXXXX-XXXXX` key step. Mock auth persists to `localStorage`.

## Performance

- Homepage loads with **zero canvases** — the glass engine is code-split behind the
  profile menu (preloaded on hover/focus) and the trailer dialog (`next/dynamic`).
- No motion library in the app bundle; filtering/navigation apply instantly.
- Hero crossfade pre-mounts the next backdrop so advances never flash black.
- Posters lazy-load at card size with a 30-day optimizer cache; long home sections use
  `content-visibility: auto`; toasts/controls are plain CSS (no per-element canvases).

## Wiring TMDB + your streaming server later

Everything renders from the `Film` shape in `lib/types.ts`, fed by `lib/movies-data.ts`
through `lib/catalog.ts`. Settings → Integrations already stores your server URL and TMDB
key on-device. To go live: fetch TMDB in `lib/catalog.ts` mapped onto `Film`
(`poster_path`/`backdrop_path` → image CDN, credits → `castDetails` with `photo`),
enrich `ratings` (IMDb/RT/Metacritic aren't in TMDB), and put stream URLs in each film's
`sources[0]` — the player and trailer surfaces pick them up automatically.
