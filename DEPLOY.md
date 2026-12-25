# Deploying Amovies to Cloudflare (Workers via OpenNext)

The repo is already prepared: `wrangler.toml`, `open-next.config.ts`, deploy scripts in
`package.json`, and `next.config.ts` calls `initOpenNextCloudflareForDev()` for local dev.
TMDB/Gemini secrets stay server-side only.

`wrangler.toml` also carries a `[build]` command (`npx opennextjs-cloudflare build`), so
**any** `wrangler deploy` — including Cloudflare's git-integration deploy step — first
rebuilds the worker from source. Pushed commits therefore always reach the live site;
never deploy a stale `.open-next/` bundle by hand. (If your dashboard has custom Build /
Deploy commands, the safe values are Build: `npx opennextjs-cloudflare build`,
Deploy: `npx opennextjs-cloudflare deploy`.)

## One-time setup (your steps — about 5 minutes)

1. **Create a Cloudflare account** at https://dash.cloudflare.com/sign-up (free plan is enough).
2. **Log in from this repo** (opens your browser to authorize):
   ```bash
   npx wrangler login
   ```
3. **First deploy** (creates the Worker named `amovies`):
   ```bash
   npm run deploy
   ```
   Wrangler prints your live URL like `https://amovies.<your-subdomain>.workers.dev`.
4. **Set the secrets** (never commit these — `wrangler secret put` stores them encrypted
   in Cloudflare, they override nothing in the repo):
   ```bash
   npx wrangler secret put TMDB_READ_ACCESS_TOKEN   # paste your TMDB read token when prompted
   npx wrangler secret put TMDB_API_KEY             # paste your TMDB API key
   npx wrangler secret put GEMINI_API_KEY           # optional — powers Ariia's plot understanding
   ```
   After setting secrets, redeploy once so the Worker picks them up: `npm run deploy`.
   (Users can also paste a Gemini key in Settings → Integrations; it's sent only to this
   server with their own AI requests.)
5. **Custom domain (optional):**
   - If your domain is already on Cloudflare DNS: Dashboard → Workers & Pages → `amovies` →
     Settings → Domains & Routes → **Add custom domain** (e.g. `amovies.pk`). Done.
   - If your domain is registered elsewhere: either move its nameservers to Cloudflare
     (recommended), or add a CNAME `www` → `amovies.<subdomain>.workers.dev` at your registrar
     and add that hostname as a custom domain the same way.

## Updating the site later

```bash
npm run deploy        # builds + deploys a new version
npm run preview       # local Cloudflare-emulated preview at http://localhost:8787
```

Rollback anytime: Dashboard → Workers & Pages → `amovies` → Deployments → **Roll back**
to any previous version.

## How it works / limits to know

- Pages are prerendered or ISR-cached at the edge; TMDB fetch responses are cached 24h
  (lists 1h), so the deployed site stays fast without a database.
- Auth, watchlist, history, ratings and settings are **browser-local** in this demo —
  they work identically on Cloudflare, they just don't sync across devices yet.
- Playback for TMDB titles goes through the Vidrift embed (client-side iframe), so no
  media storage is needed on Cloudflare. The 7 open-cinema shorts stream from archive.org.
- The old self-hosted `/api/media` route (filesystem, `MEDIA_ROOT`) is **not** used by the
  current UI and won't run on Workers — ignore it unless you self-host files later.
- ISR/prerender pages are cached in R2 (`NEXT_INC_CACHE_R2_BUCKET`, see
  `open-next.config.ts`) and served from the edge across isolates.
- Security headers (CSP, HSTS, nosniff, frame/referrer/permissions policies) are sent by
  `next.config.ts`; public APIs have an in-isolate burst limiter. This is not a
  durable quota: configure Cloudflare rate limiting/WAF rules for `/api/search`
  (especially AI search) before relying on it to cap upstream spend. Isolate
  memory is not shared across requests or deployments.

## Cloudflare performance settings worth checking (dashboard)

Zone-level toggles apply to a custom domain (not `workers.dev`); worker-level ones apply everywhere:

- **Workers & Pages → `movies` → Settings → Advanced:** observability/logs on (already set in
  `wrangler.toml`); Smart Placement can be enabled to co-locate the worker near TMDB/origin —
  test before/after, keep only if latency improves.
- **Custom domain zone → Speed:** enable Brotli, HTTP/3 (QUIC), Early Hints; Auto Minify is
  unnecessary (build output is already minified) — leave off to avoid double-processing.
- **Caching → Tiered Cache:** enable (free) so edge caches share entries; Cache Rules are
  unnecessary — the worker already sends precise `Cache-Control`/`s-maxage` headers.
- **Workers Builds:** build command `npm run build` now produces the OpenNext bundle itself
  (see `scripts/build.mjs`), or set it explicitly to `npx opennextjs-cloudflare build`;
  deploy command `npx wrangler deploy`.
- Keep a Linux CI build (WSL or hosted runner) authoritative; OpenNext warns that its
  Windows build path is not fully supported.

## Supabase auth setup (Google + email)

Code is wired (browser client in `lib/supabase/client.ts`, session sync in
`components/auth/auth-provider.tsx`, Google/email UI in the profile menu) and activates
automatically once the public env vars exist — the local demo auth stays as fallback.

1. Create/select a project at supabase.com → **Settings → API**: copy Project URL + `anon` key.
2. Locally add to `.env.local`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
   On Cloudflare add the same two as **Vars** (they’re public by design) on the `movies` worker,
   then redeploy. Rebuild required — `NEXT_PUBLIC_*` values are baked in at build time.
3. **Authentication → URL Configuration:** Site URL = `https://movies.ashish-jayshreeram.workers.dev`;
   add Redirect URL `http://localhost:3000/` for local dev.
4. **Authentication → Providers → Google:** enable, paste a Google OAuth Web client
   id/secret (Google Cloud Console → APIs & Services → Credentials), and add Supabase’s
   callback `https://<project-ref>.supabase.co/auth/v1/callback` as an authorized redirect URI there.
5. Email/password works out of the box once the vars exist (email confirmation can be toggled
   under Authentication → Providers → Email). Moving watchlist/history into Supabase tables
   with RLS is the next step when you’re ready to sync across devices.

## Local development (unchanged)

```bash
npm run dev     # http://localhost:3000, Cloudflare bindings available via initOpenNextCloudflareForDev
```
