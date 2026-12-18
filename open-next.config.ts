import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";

// OpenNext → Cloudflare Workers adapter config.
// Incremental (ISR/prerender) cache lives in R2 so prerendered pages are
// served from the edge cache across isolates instead of re-rendering —
// the main latency lever available from the Cloudflare side.
export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
});
