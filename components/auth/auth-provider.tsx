"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getSupabase, isSupabaseConfigured, supabaseDisplayName } from "@/lib/supabase/client";

export interface AuthUser {
  name: string;
  email: string;
  /** Which system signed this user in ("local" demo auth or "supabase"). */
  provider?: "local" | "supabase";
}

interface AuthContextValue {
  user: AuthUser | null;
  hydrated: boolean;
  signIn: (user: AuthUser) => void;
  signOut: () => void;
  /** True when NEXT_PUBLIC_SUPABASE_* env vars are present. */
  supabaseReady: boolean;
  /** Redirects to Google sign-in (Supabase OAuth). Returns an error message or null. */
  signInWithGoogle: () => Promise<string | null>;
  /** Email + password sign-in. Returns an error message or null on success. */
  signInWithEmail: (email: string, password: string) => Promise<string | null>;
  /** Email + password sign-up. Returns an error/notice message or null when signed in. */
  signUpWithEmail: (email: string, password: string) => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const STORAGE_KEY = "nocturne-user";

function readUser(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser> | null;
    if (!parsed || typeof parsed.email !== "string" || typeof parsed.name !== "string") return null;
    const email = parsed.email.trim().slice(0, 200);
    const name = parsed.name.trim().slice(0, 80);
    if (!email || !name) return null;
    return {
      name,
      email,
      provider: parsed.provider === "supabase" ? "supabase" : "local",
    };
  } catch {
    return null;
  }
}

function storeUser(next: AuthUser | null) {
  try {
    if (next) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // storage unavailable — session lives in memory only
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const supabaseReady = isSupabaseConfigured();

  const applySupabaseSession = useCallback(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      const sessionUser = data.session?.user;
      if (sessionUser?.email) {
        const next: AuthUser = {
          name: supabaseDisplayName(sessionUser),
          email: sessionUser.email,
          provider: "supabase",
        };
        setUser(next);
        storeUser(next);
      }
    });
  }, []);

  useEffect(() => {
    setUser(readUser());
    setHydrated(true);
    const sync = () => setUser(readUser());
    window.addEventListener("storage", sync);

    // Supabase session (Google redirect back, email login, token refresh)
    const supabase = getSupabase();
    let subscription: { unsubscribe: () => void } | undefined;
    if (supabase) {
      applySupabaseSession();
      subscription = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user?.email) {
          const next: AuthUser = {
            name: supabaseDisplayName(session.user),
            email: session.user.email,
            provider: "supabase",
          };
          setUser(next);
          storeUser(next);
        } else {
          setUser((current) => {
            if (current?.provider === "supabase") {
              storeUser(null);
              return null;
            }
            return current;
          });
        }
      }).data.subscription;
    }

    return () => {
      window.removeEventListener("storage", sync);
      subscription?.unsubscribe();
    };
  }, [applySupabaseSession]);

  const signIn = useCallback((next: AuthUser) => {
    const safe: AuthUser = { ...next, provider: next.provider ?? "local" };
    setUser(safe);
    storeUser(safe);
  }, []);

  const signOut = useCallback(() => {
    setUser(null);
    storeUser(null);
    const supabase = getSupabase();
    if (supabase) void supabase.auth.signOut().catch(() => undefined);
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<string | null> => {
    const supabase = getSupabase();
    if (!supabase) return "Google sign-in isn't configured yet.";
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/` },
    });
    return error ? error.message : null;
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string): Promise<string | null> => {
    const supabase = getSupabase();
    if (!supabase) return "Email sign-in isn't configured yet.";
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return error.message;
    if (data.user?.email) {
      const next: AuthUser = { name: supabaseDisplayName(data.user), email: data.user.email, provider: "supabase" };
      setUser(next);
      storeUser(next);
    }
    return null;
  }, []);

  const signUpWithEmail = useCallback(async (email: string, password: string): Promise<string | null> => {
    const supabase = getSupabase();
    if (!supabase) return "Email sign-up isn't configured yet.";
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: `${window.location.origin}/` },
    });
    if (error) return error.message;
    if (data.session?.user?.email) {
      const next: AuthUser = { name: supabaseDisplayName(data.session.user), email: data.session.user.email, provider: "supabase" };
      setUser(next);
      storeUser(next);
      return null;
    }
    return "Account created — check your email to confirm, then sign in.";
  }, []);

  const value = useMemo(
    () => ({ user, hydrated, signIn, signOut, supabaseReady, signInWithGoogle, signInWithEmail, signUpWithEmail }),
    [user, hydrated, signIn, signOut, supabaseReady, signInWithGoogle, signInWithEmail, signUpWithEmail],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
