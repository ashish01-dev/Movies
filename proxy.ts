import { NextResponse, type NextRequest } from "next/server";

/**
 * Per-request nonce-based Content Security Policy.
 *
 * Every page response gets a fresh random nonce. Next.js reads the CSP
 * header from the request and puts the same nonce on its inline bootstrap
 * scripts and chunks, so production no longer needs 'unsafe-inline' for
 * scripts. 'strict-dynamic' lets those trusted scripts load the rest
 * (including the YouTube IFrame API added at runtime).
 *
 * style-src keeps 'unsafe-inline' because React renders many style
 * attributes (cover positions, colors) and Tailwind injects inline styles.
 */
function buildCsp(nonce: string, isDev: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://www.youtube.com https://static.cloudflareinsights.com${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://image.tmdb.org https://i.ytimg.com https://img.youtube.com",
    "media-src 'self' blob: data: https://archive.org https://*.archive.org",
    "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://streamrip.fun https://www.streamrip.fun https://embed.vidrift.net https://cinesrc.st https://player.anthra.to https://www.vidy.st https://vidnest.pro https://web.nxsha.app https://embedwave.cc https://vidsrc.mov https://vidsrc.sh",
    `connect-src 'self' https://api.themoviedb.org https://image.tmdb.org https://*.supabase.co wss://*.supabase.co https://cloudflareinsights.com${isDev ? " ws: wss:" : ""}`,
    "font-src 'self' data:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce, process.env.NODE_ENV === "development");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("content-security-policy", csp);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      // Pages and API routes. Static files, optimized images and public
      // assets with an extension do not need a document CSP.
      source: "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.[a-zA-Z0-9]+$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
