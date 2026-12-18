import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

/**
 * Browser Supabase client (anon key only — safe for the client).
 * Configured via NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY
 * (see .env.example + DEPLOY.md "Supabase auth setup"). When those public
 * env vars are absent the site simply keeps using the local demo auth —
 * nothing breaks, and no Supabase code path runs.
 */
let cached: SupabaseClient | null | undefined;

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function getSupabase(): SupabaseClient | null {
  if (cached !== undefined) return cached;
  cached = isSupabaseConfigured()
    ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null;
  return cached;
}

/** Display name for the existing UI (avatar, menus): Google name → email prefix. */
export function supabaseDisplayName(user: User): string {
  const meta = user.user_metadata ?? {};
  const full = typeof meta.full_name === "string" && meta.full_name.trim() ? meta.full_name.trim() : null;
  const preferred = typeof meta.preferred_username === "string" && meta.preferred_username.trim() ? meta.preferred_username.trim() : null;
  if (full) return full;
  if (preferred) return preferred;
  const email = user.email ?? "";
  const prefix = email.split("@")[0]?.replace(/[._-]+/g, " ").trim();
  return prefix || "Cinephile";
}
