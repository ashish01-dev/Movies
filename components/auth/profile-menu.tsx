"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  BellRing,
  Bookmark,
  Check,
  ChevronLeft,
  Copy,
  Eye,
  EyeOff,
  FolderOpen,
  History,
  KeyRound,
  LogIn,
  LogOut,
  Rocket,
  Settings2,
  UserPlus,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { PersonAvatar } from "@/components/media/person-avatar";
import { useMyList } from "@/components/auth/my-list-provider";
import { GlassDialog, GlassDialogContent } from "@/components/liquid-glass/glass-dialog";
import {
  GlassMenu,
  GlassMenuCheckboxItem,
  GlassMenuContent,
  GlassMenuGroup,
  GlassMenuItem,
  GlassMenuLabel,
  GlassMenuSeparator,
  GlassMenuTrigger,
} from "@/components/liquid-glass/glass-menu";
import { toast } from "@/lib/toast";
import { updateSettings, useSettings } from "@/lib/settings";
import { cn } from "@/lib/format";

type View = "signin" | "signup" | "forgot" | "key";

const COLLAGE = [
  { src: "https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg", rotate: "-8deg", mt: "mt-3" },
  { src: "https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg", rotate: "-3deg", mt: "mt-0" },
  { src: "https://image.tmdb.org/t/p/w500/udDclJoHjfjb8Ekgsd4FDteOkCU.jpg", rotate: "3deg", mt: "mt-1" },
  { src: "https://image.tmdb.org/t/p/w500/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg", rotate: "7deg", mt: "mt-3" },
  { src: "https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg", rotate: "-5deg", mt: "mt-2" },
];

const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;

function prettyName(username: string) {
  return username
    .replace(/[._-]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ") || "Cinephile";
}

function makeRecoveryKey() {
  const chunk = () =>
    Array.from({ length: 5 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)]).join("");
  return `${chunk()}-${chunk()}-${chunk()}-${chunk()}`;
}

/** Multicolor Google "G" mark for the Supabase OAuth button. */
function GoogleG({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 4.5-5.5 4.5-8.8Z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1 .7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.3v3.1C3.3 21.3 7.3 24 12 24Z" />
      <path fill="#FBBC05" d="M5.4 14.4A7.2 7.2 0 0 1 5 12c0-.9.2-1.7.4-2.4V6.5H1.3A11.9 11.9 0 0 0 0 12c0 1.9.5 3.7 1.3 5.3l4.1-3Z" />
      <path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.5l4.1 3.1C6.3 6.8 8.9 4.7 12 4.7Z" />
    </svg>
  );
}

const inputCls =
  "h-10 w-full rounded-lg border border-white/10 bg-white/[0.05] px-3.5 text-[14px] text-white placeholder:text-neutral-500 outline-none transition focus:border-white/35 focus:bg-white/[0.07] sm:h-11 sm:rounded-xl";
const labelCls = "text-[14px] font-medium text-white";
const helperCls = "text-[11.5px] text-neutral-500";
const errorCls = "text-[12.5px] text-red-400";

function PasswordInput({
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  right,
}: {
  label: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  autoComplete?: string;
  right?: React.ReactNode;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3">
        <label className={labelCls}>{label}</label>
        {right}
      </div>
      <div className="relative">
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className={cn(inputCls, "pr-11")}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? "Hide password" : "Show password"}
          className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-[10px] text-neutral-400 transition hover:text-white"
        >
          {show ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </div>
  );
}

/**
 * Profile icon with a liquid-glass menu (Sign in / Create account, or
 * My List / Settings / Sign out when signed in). The sign-in popup itself
 * follows ShuttleTV's design A–Z — poster-collage header, username
 * accounts, recovery-key signup, reset view — inside the glass dialog.
 */
export function ProfileMenu() {
  const router = useRouter();
  const { user, signIn, signOut, supabaseReady, signInWithGoogle, signInWithEmail, signUpWithEmail } = useAuth();
  const { ids } = useMyList();
  const settings = useSettings();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [view, setView] = useState<View>("signin");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [recoveryKeyInput, setRecoveryKeyInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [generatedKey, setGeneratedKey] = useState("");
  const [copied, setCopied] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [supaEmail, setSupaEmail] = useState("");
  const [supaPassword, setSupaPassword] = useState("");
  const [supaError, setSupaError] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);

  // Switching views starts at the top of the dialog, instantly.
  useEffect(() => {
    if (!dialogOpen) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = 0;
  }, [view, dialogOpen]);

  // When a validation message appears, bring it — and the submit button
  // under it — into view instead of leaving them below the fold.
  useEffect(() => {
    if (!dialogOpen || !error) return;
    const frame = window.requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [error, dialogOpen]);

  const openDialog = (next: View) => {
    setView(next);
    setError(null);
    setDialogOpen(true);
  };

  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      openDialog(detail === "signup" ? "signup" : "signin");
    };
    window.addEventListener("nocturne:open-signin", onOpen as EventListener);
    return () => window.removeEventListener("nocturne:open-signin", onOpen as EventListener);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const validateUsername = () => {
    if (!USERNAME_RE.test(username.trim())) {
      setError("Enter a username — 3 to 20 characters: letters, numbers and underscores.");
      return false;
    }
    return true;
  };

  const validatePassword = () => {
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return false;
    }
    if (confirm !== password) {
      setError("Passwords do not match.");
      return false;
    }
    return true;
  };

  const completeAuth = (cleanUsername: string, welcome: string) => {
    signIn({ name: prettyName(cleanUsername), email: `${cleanUsername.toLowerCase()}@amovies.app`, provider: "local" });
    setBusy(false);
    setDialogOpen(false);
    toast.success(welcome, {
      description: "Your list and progress stay in this browser.",
    });
  };

  const submitSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateUsername()) return;
    if (password.length < 1) {
      setError("Enter your password.");
      return;
    }
    setError(null);
    setBusy(true);
    window.setTimeout(() => completeAuth(username.trim(), "Welcome back"), 700);
  };

  const submitGoogle = async () => {
    setSupaError(null);
    setBusy(true);
    const err = await signInWithGoogle();
    setBusy(false);
    if (err) setSupaError(err);
    // On success the browser redirects to Google and back with a session.
  };

  const submitSupaEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supaEmail.trim() || supaPassword.length < 6) {
      setSupaError("Enter your email and a password of at least 6 characters.");
      return;
    }
    setSupaError(null);
    setBusy(true);
    const err = await signInWithEmail(supaEmail, supaPassword);
    setBusy(false);
    if (err) {
      setSupaError(err);
      return;
    }
    setDialogOpen(false);
    toast.success("Signed in", { description: "Welcome back to Amovies." });
  };

  const submitSupaSignUp = async () => {
    if (!supaEmail.trim() || supaPassword.length < 6) {
      setSupaError("Enter your email and a password of at least 6 characters.");
      return;
    }
    setSupaError(null);
    setBusy(true);
    const notice = await signUpWithEmail(supaEmail, supaPassword);
    setBusy(false);
    if (notice) {
      setSupaError(notice);
      return;
    }
    setDialogOpen(false);
    toast.success("Account created", { description: "You're signed in to Amovies." });
  };

  const submitSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateUsername() || !validatePassword()) return;
    setError(null);
    setBusy(true);
    window.setTimeout(() => {
      setGeneratedKey(makeRecoveryKey());
      setBusy(false);
      setView("key");
    }, 700);
  };

  const submitReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateUsername()) return;
    if (!/^[A-Z0-9]{5}(-[A-Z0-9]{5}){3}$/i.test(recoveryKeyInput.trim())) {
      setError("Enter the 20-character recovery key you saved at signup (XXXXX-XXXXX-XXXXX-XXXXX).");
      return;
    }
    if (!validatePassword()) return;
    setError(null);
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      setView("signin");
      setPassword("");
      setConfirm("");
      toast.success("Password reset", { description: "Sign in with your new password." });
    }, 700);
  };

  const copyKey = async () => {
    try {
      await navigator.clipboard.writeText(generatedKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable — key stays visible to copy manually
    }
  };

  const finishKeyView = () => {
    const name = prettyName(username.trim());
    signIn({ name, email: `${username.trim().toLowerCase()}@amovies.app`, provider: "local" });
    setDialogOpen(false);
    toast.success("Account created", {
      description: supabaseReady
        ? `Welcome, ${name} — keep your recovery key somewhere safe.`
        : `Welcome, ${name} — your profile is saved on this device only.`,
    });
  };

  const handleSignOut = () => {
    const first = user?.name.split(" ")[0] ?? "Guest";
    signOut();
    toast("Signed out", { description: `See you soon, ${first}. Your list is kept on this device.` });
  };

  const tabs = (
    <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-white/[0.06] p-1" role="tablist" aria-label="Sign in or create account">
      {(["signin", "Create account"] as const).map((label, i) => {
        const value: View = i === 0 ? "signin" : "signup";
        const active = view === value;
        return (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => {
              setView(value);
              setError(null);
            }}
            className={cn(
              "h-9 rounded-[10px] text-[14px] font-medium transition duration-200",
              active ? "bg-white text-black" : "text-white/60 hover:text-white",
            )}
          >
            {label === "signin" ? "Sign in" : label}
          </button>
        );
      })}
    </div>
  );

  const submitBtnCls =
    "flex h-11 w-full items-center justify-center rounded-[10px] bg-white text-[15px] font-semibold text-black transition duration-200 hover:bg-white/85 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60";

  const closeButton = (floating: boolean) => (
    <button
      type="button"
      onClick={() => setDialogOpen(false)}
      aria-label="Close"
      className={cn(
        "grid h-8 w-8 shrink-0 place-items-center rounded-lg border text-white/80 transition hover:text-white",
        floating
          ? "absolute right-3 top-3 z-30 border-white/15 bg-black/55 hover:bg-black"
          : "border-white/10 bg-white/[0.04] hover:bg-white/[0.1]",
      )}
    >
      <X size={15} />
    </button>
  );

  const brand = (size: "sm" | "lg") => (
    <span className="flex items-center gap-2">
      <Rocket size={size === "lg" ? 18 : 16} className="fill-white text-white" aria-hidden />
      <span className={cn("font-semibold tracking-tight text-white", size === "lg" ? "text-[18px]" : "text-[16px]")}>
        Amovies<span className="text-sky-300">.</span>
      </span>
    </span>
  );

  // Remount the glass menu and dialog when the Liquid Glass setting changes,
  // so they start cleanly in the right mode (glass canvas or CSS fallback).
  const glassKey = settings.liquidGlass ? "glass-on" : "glass-off";

  return (
    <>
      <GlassMenu key={`menu-${glassKey}`}>
        <GlassMenuTrigger
          aria-label={user ? `Account menu for ${user.name}` : "Account menu — sign in"}
          className="group h-[46px]! w-[46px]! min-w-[46px]! rounded-full! border-white/20! bg-gradient-to-br! from-white/[0.14]! to-black/60! px-0! text-white shadow-[0_8px_32px_rgba(0,0,0,0.35)]! backdrop-blur-2xl! backdrop-saturate-150! transition duration-200 hover:border-brass/50! hover:shadow-[0_0_0_3px_rgba(245,197,24,0.08),0_12px_36px_rgba(0,0,0,0.4)]! active:scale-95"
        >
          <span className="relative grid place-items-center">
            {user ? (
              <PersonAvatar name={user.name} className="h-[33px] w-[33px] text-[11px] ring-1 ring-white/25" />
            ) : (
              <span className="grid h-[33px] w-[33px] place-items-center rounded-full bg-gradient-to-br from-brass via-[#d6a915] to-[#8d6b12] text-void shadow-[inset_0_1px_2px_rgba(255,255,255,0.45)]">
                <UserRound size={15} strokeWidth={2.2} />
              </span>
            )}
            <span
              aria-hidden
              className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-black/40 ${user ? "bg-emerald-400" : "bg-white/40"}`}
            />
          </span>
        </GlassMenuTrigger>

        <GlassMenuContent align="end" className="min-w-64">
          {user ? (
            <>
              <GlassMenuGroup>
                <GlassMenuLabel>
                  <span className="flex items-center gap-3 py-1">
                    <PersonAvatar name={user.name} className="h-9 w-9 text-[11px]" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{user.name}</span>
                      <span className="block truncate text-xs opacity-60">@{user.email.split("@")[0]}</span>
                    </span>
                  </span>
                </GlassMenuLabel>
              </GlassMenuGroup>
              <GlassMenuSeparator />
              <GlassMenuGroup>
                <GlassMenuItem onSelect={() => router.push("/list")}>
                  <Bookmark /> My List
                  <span className="ml-auto text-xs tabular-nums opacity-50">{ids.length}</span>
                </GlassMenuItem>
                <GlassMenuItem onSelect={() => router.push("/settings")}>
                  <Settings2 /> Settings
                </GlassMenuItem>
                <GlassMenuCheckboxItem
                  value="feed"
                  checked={settings.episodeNotifications}
                  onCheckedChange={(checked: boolean) => updateSettings({ episodeNotifications: checked })}
                >
                  New episode alerts
                </GlassMenuCheckboxItem>
              </GlassMenuGroup>
              <GlassMenuSeparator />
              <GlassMenuItem destructive onSelect={handleSignOut}>
                <LogOut /> Sign out
              </GlassMenuItem>
            </>
          ) : (
            <>
              <GlassMenuGroup>
                <GlassMenuLabel>Guest mode</GlassMenuLabel>
                <GlassMenuItem onSelect={() => openDialog("signin")}>
                  <LogIn /> Sign in
                </GlassMenuItem>
                <GlassMenuItem onSelect={() => openDialog("signup")}>
                  <UserPlus /> Create account
                </GlassMenuItem>
              </GlassMenuGroup>
              <GlassMenuSeparator />
              <GlassMenuGroup>
                <GlassMenuItem onSelect={() => router.push("/list")}>
                  <Bookmark /> My List
                  <span className="ml-auto text-xs tabular-nums opacity-50">{ids.length}</span>
                </GlassMenuItem>
                <GlassMenuCheckboxItem
                  value="feed"
                  checked={settings.episodeNotifications}
                  onCheckedChange={(checked: boolean) => updateSettings({ episodeNotifications: checked })}
                >
                  New episode alerts
                </GlassMenuCheckboxItem>
              </GlassMenuGroup>
            </>
          )}
        </GlassMenuContent>
      </GlassMenu>

      <GlassDialog key={`dialog-${glassKey}`} open={dialogOpen} onOpenChange={setDialogOpen}>
        <GlassDialogContent
          tint={0.92}
          blur={5}
          dim={0.55}
          className="max-h-[96svh] gap-0! rounded-2xl! p-0!"
        >
          <div className="flex min-h-0 w-full flex-col overflow-hidden rounded-2xl">
            {view === "signin" || view === "signup" ? (
              <div className="relative h-[104px] shrink-0 overflow-hidden bg-[#0b0c0e] sm:h-[114px]">
                <div className="absolute inset-x-0 top-2.5 flex items-start justify-center gap-2.5 px-8 sm:gap-3" aria-hidden>
                  {COLLAGE.map((p, i) => (
                    <div
                      key={i}
                      className={cn(
                        "relative aspect-[2/3] w-[58px] shrink-0 overflow-hidden rounded-md shadow-[0_14px_30px_rgba(0,0,0,0.55)] sm:w-[68px] sm:rounded-lg",
                        p.mt,
                      )}
                      style={{ transform: `rotate(${p.rotate})` }}
                    >
                      <Image src={p.src} alt="" fill sizes="72px" className="object-cover" />
                    </div>
                  ))}
                </div>
                <div
                  aria-hidden
                  className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#111214] via-[#111214]/85 to-transparent"
                />
                <div className="absolute bottom-3 left-5 sm:left-6">{brand("lg")}</div>
                {closeButton(true)}
              </div>
            ) : (
              <div className="flex h-14 shrink-0 items-center justify-between px-5 sm:px-6">
                {brand("sm")}
                {closeButton(false)}
              </div>
            )}

            <div
              ref={scrollRef}
              className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-5 pb-5 pt-4 [scrollbar-width:none] sm:px-6 sm:pb-6 sm:pt-5 [&::-webkit-scrollbar]:hidden"
            >
              {view === "signin" && (
                <div className="flex flex-col gap-4">
                  <div>
                    <h2 className="text-[18px] font-semibold leading-snug text-white">
                      {supabaseReady ? "Sign in to your account" : "Sign in on this device"}
                    </h2>
                    <p className="mt-1 text-[13.5px] leading-snug text-white/70">
                      {supabaseReady
                        ? "Your list and progress remain in this browser for now."
                        : "Your profile, list, and progress stay in this browser."}
                    </p>
                  </div>
                  {tabs}
                  <form onSubmit={submitSignIn} className="flex flex-col gap-3.5">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="nocturne-username" className={labelCls}>Username</label>
                      <input
                        id="nocturne-username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Your username"
                        autoComplete="username"
                        className={inputCls}
                      />
                    </div>
                    <PasswordInput
                      label="Password"
                      value={password}
                      onChange={setPassword}
                      placeholder="Your password"
                      autoComplete="current-password"
                      right={
                        <button
                          type="button"
                          onClick={() => {
                            setView("forgot");
                            setError(null);
                          }}
                                                  className="text-[13px] font-medium text-white/70 transition hover:text-white"
                      >
                          Forgot password?
                        </button>
                      }
                    />
                    {error ? <p role="alert" className={errorCls}>{error}</p> : null}
                    {!supabaseReady ? <p className={helperCls}>This profile is only available in this browser.</p> : null}
                    <button type="submit" disabled={busy} className={submitBtnCls}>
                      {busy ? "Signing in…" : "Sign in"}
                    </button>
                  </form>

                  {supabaseReady ? (
                    <>
                      <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500">
                        <span aria-hidden className="h-px flex-1 bg-white/10" />
                        Or continue with
                        <span aria-hidden className="h-px flex-1 bg-white/10" />
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void submitGoogle()}
                        className="flex h-11 w-full items-center justify-center gap-2.5 rounded-[10px] border border-white/15 bg-white/[0.06] text-[14px] font-semibold text-white transition duration-200 hover:bg-white/[0.12] active:scale-[0.98] disabled:opacity-60"
                      >
                        <GoogleG />
                        Continue with Google
                      </button>
                      {!emailOpen ? (
                        <button
                          type="button"
                          onClick={() => {
                            setEmailOpen(true);
                            setSupaError(null);
                          }}
                          className="self-center text-[13px] font-medium text-white/60 underline-offset-4 transition hover:text-white hover:underline"
                        >
                          Sign in with email instead
                        </button>
                      ) : (
                        <form onSubmit={(e) => void submitSupaEmail(e)} className="flex flex-col gap-3">
                          <input
                            type="email"
                            value={supaEmail}
                            onChange={(e) => setSupaEmail(e.target.value)}
                            placeholder="Email address"
                            autoComplete="email"
                            aria-label="Email address"
                            className={inputCls}
                          />
                          <PasswordInput
                            label="Password"
                            value={supaPassword}
                            onChange={setSupaPassword}
                            placeholder="Your password"
                            autoComplete="current-password"
                          />
                          {supaError ? (
                            <p role="alert" className={errorCls}>
                              {supaError}
                            </p>
                          ) : null}
                          <button type="submit" disabled={busy} className={submitBtnCls}>
                            {busy ? "Please wait…" : "Sign in with Email"}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void submitSupaSignUp()}
                            className="self-center text-[13px] font-medium text-white/60 underline-offset-4 transition hover:text-white hover:underline disabled:opacity-60"
                          >
                            New here? Create an email account
                          </button>
                        </form>
                      )}
                    </>
                  ) : null}
                </div>
              )}

              {view === "signup" && (
                <div className="flex flex-col gap-4">
                  <div>
                    <h2 className="text-[18px] font-semibold leading-snug text-white">
                      Create your account
                    </h2>
                    {supabaseReady ? (
                      <ul className="mt-2 hidden flex-col gap-1.5 text-[12.5px] text-white/80 sm:flex sm:text-[13px]">
                        <li className="flex items-center gap-2">
                          <FolderOpen size={14} className="shrink-0 text-sky-300" /> Manage a profile and saved account
                        </li>
                        <li className="flex items-center gap-2">
                          <History size={14} className="shrink-0 text-sky-300" /> Sign in with Google or email
                        </li>
                        <li className="flex items-center gap-2">
                          <BellRing size={14} className="shrink-0 text-sky-300" /> Device-local list and progress are not synced yet
                        </li>
                      </ul>
                    ) : null}
                    <p className="mt-1.5 text-[12.5px] text-white/70 sm:hidden">
                      {supabaseReady ? "Account sign-in is available; list and progress stay on this device for now." : "Your profile is saved on this device only."}
                    </p>
                    {!supabaseReady ? (
                      <p className="mt-2 text-[12.5px] leading-snug text-white/65">
                        Your profile, list, and progress stay in this browser.
                      </p>
                    ) : null}
                  </div>
                  {tabs}
                  <form onSubmit={submitSignUp} className="flex flex-col gap-3.5">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="nocturne-new-username" className={labelCls}>Username</label>
                      <input
                        id="nocturne-new-username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Choose a username"
                        autoComplete="username"
                        className={inputCls}
                      />
                      <p className={helperCls}>3 to 20 characters. Letters, numbers and underscores.</p>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <PasswordInput
                        label="Password"
                        value={password}
                        onChange={setPassword}
                        placeholder="Create a password"
                        autoComplete="new-password"
                      />
                      <p className={helperCls}>At least 8 characters</p>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="nocturne-confirm" className={labelCls}>Confirm password</label>
                      <input
                        id="nocturne-confirm"
                        type="password"
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                        placeholder="Type it again"
                        autoComplete="new-password"
                        className={inputCls}
                      />
                    </div>
                    <div className="flex items-start gap-2.5 rounded-lg border border-white/10 bg-white/[0.03] p-3">
                      <KeyRound size={15} className="mt-0.5 shrink-0 text-neutral-400" aria-hidden />
                      <p className="text-[12.5px] leading-snug text-neutral-300">
                        No email needed — you&rsquo;ll get a recovery key instead. It&rsquo;s the only way back in
                        if you forget your password.
                      </p>
                    </div>
                    {error ? <p role="alert" className={errorCls}>{error}</p> : null}
                    <button type="submit" disabled={busy} className={submitBtnCls}>
                      {busy ? "Creating account…" : "Create account"}
                    </button>
                  </form>
                </div>
              )}

              {view === "forgot" && (
                <div className="flex flex-col gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setView("signin");
                      setError(null);
                    }}
                    className="-ml-0.5 inline-flex items-center gap-1 self-start text-[13.5px] font-medium text-white/70 transition hover:text-white"
                  >
                    <ChevronLeft size={16} /> Sign in
                  </button>
                  <div>
                    <h2 className="text-[18px] font-semibold leading-snug text-white">Reset your password</h2>
                    <p className="mt-1 text-[13.5px] leading-snug text-white/70">
                      Enter your username and the recovery key you saved when you signed up.
                    </p>
                  </div>
                  <form onSubmit={submitReset} className="flex flex-col gap-3.5">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="nocturne-reset-username" className={labelCls}>Username</label>
                      <input
                        id="nocturne-reset-username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Your username"
                        autoComplete="username"
                        className={inputCls}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="nocturne-recovery-key" className={labelCls}>Recovery key</label>
                      <input
                        id="nocturne-recovery-key"
                        value={recoveryKeyInput}
                        onChange={(e) => setRecoveryKeyInput(e.target.value.toUpperCase())}
                        placeholder="XXXXX-XXXXX-XXXXX-XXXXX"
                        autoComplete="off"
                        spellCheck={false}
                        className={cn(inputCls, "font-mono tracking-[0.14em]")}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <PasswordInput
                        label="New password"
                        value={password}
                        onChange={setPassword}
                        placeholder="Create a new password"
                        autoComplete="new-password"
                      />
                      <p className={helperCls}>At least 8 characters</p>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="nocturne-reset-confirm" className={labelCls}>Confirm new password</label>
                      <input
                        id="nocturne-reset-confirm"
                        type="password"
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                        placeholder="Type it again"
                        autoComplete="new-password"
                        className={inputCls}
                      />
                    </div>
                    {error ? <p role="alert" className={errorCls}>{error}</p> : null}
                    <button type="submit" disabled={busy} className={submitBtnCls}>
                      {busy ? "Resetting…" : "Reset password"}
                    </button>
                  </form>
                </div>
              )}

              {view === "key" && (
                <div className="flex flex-col gap-4">
                  <div>
                    <h2 className="text-[18px] font-semibold leading-snug text-white">Save your recovery key</h2>
                    <p className="mt-1 text-[13.5px] leading-snug text-white/70">
                      This key is the only way back into your account. Store it somewhere safe — we can&rsquo;t
                      recover it for you.
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/12 bg-white/[0.04] px-4 py-4 text-center">
                    <p className="break-all font-mono text-[15px] font-semibold tracking-[0.18em] text-white">{generatedKey}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyKey()}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] border border-white/20 bg-white/[0.05] text-[14px] font-semibold text-white transition hover:border-white/45 hover:bg-white/[0.08] active:scale-[0.99]"
                  >
                    {copied ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
                    {copied ? "Copied" : "Copy recovery key"}
                  </button>
                  <button type="button" onClick={finishKeyView} className={submitBtnCls}>
                    I&rsquo;ve saved my key
                  </button>
                </div>
              )}
            </div>
          </div>
        </GlassDialogContent>
      </GlassDialog>
    </>
  );
}
