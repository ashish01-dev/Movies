import { spawnSync } from "node:child_process";

/**
 * Build entry point (`npm run build`).
 *
 * OpenNext's build internally runs `npm run build` to produce the Next.js
 * output first — with NEXT_PRIVATE_STANDALONE=true set in its env. So:
 *
 *  - Outer invocation (developer / Cloudflare dashboard `npm run build`):
 *    run the full OpenNext build, producing `.open-next/worker.js`.
 *  - Inner invocation (from OpenNext, NEXT_PRIVATE_STANDALONE=true):
 *    run plain `next build` and exit — no infinite recursion.
 *
 * This makes the default `npm run build` command work on Cloudflare
 * Workers Builds (which expects the OpenNext bundle to exist before the
 * deploy step runs `opennextjs-cloudflare deploy`).
 */
const isInnerNextBuild = process.env.NEXT_PRIVATE_STANDALONE === "true";
const args = isInnerNextBuild ? ["next", "build"] : ["opennextjs-cloudflare", "build"];

const result = spawnSync("npx", args, {
  stdio: "inherit",
  shell: true,
  env: process.env,
});

process.exit(result.status ?? 1);
