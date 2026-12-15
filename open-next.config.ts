import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// OpenNext → Cloudflare Workers adapter config.
// Defaults are fine for this app (static prerender + TMDB fetch cache);
// see DEPLOY.md for the optional R2 incremental-cache upgrade.
export default defineCloudflareConfig();
