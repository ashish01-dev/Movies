"use client";

import {
  Captions,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  GripVertical,
  LayoutGrid,
  Link2,
  Palette,
  Play,
  RotateCcw,
  Settings as SettingsIcon,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { PersonAvatar } from "@/components/media/person-avatar";
import { PROGRESS_EVENT } from "@/lib/progress";
import {
  HOME_SECTIONS,
  resetSettings,
  updateSettings,
  useSettings,
  type HomeSectionSetting,
} from "@/lib/settings";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/format";

type Tab = "playback" | "appearance" | "layout" | "subtitles" | "integrations" | "reset";

const TABS: Array<{ value: Tab; label: string; icon: typeof Play }> = [
  { value: "playback", label: "Playback", icon: Play },
  { value: "appearance", label: "Appearance", icon: Palette },
  { value: "layout", label: "Home Layout", icon: LayoutGrid },
  { value: "subtitles", label: "Subtitles", icon: Captions },
  { value: "integrations", label: "Integrations", icon: Link2 },
  { value: "reset", label: "Reset", icon: RotateCcw },
];

const ACCENTS = [
  { name: "Purple", hex: "#a78bfa" },
  { name: "Blue", hex: "#60a5fa" },
  { name: "Red", hex: "#f87171" },
  { name: "Green", hex: "#4ade80" },
  { name: "Orange", hex: "#fb923c" },
  { name: "Pink", hex: "#f472b6" },
  { name: "Cyan", hex: "#22d3ee" },
];

function SwitchBtn({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-7 w-[46px] shrink-0 rounded-[10px] transition duration-200 active:scale-95",
        checked ? "bg-white" : "bg-white/[0.15]",
      )}
    >
      <span
        className={cn(
          "absolute top-1 h-5 w-5 rounded-[10px] transition-all duration-200",
          checked ? "left-[24px] bg-black" : "left-1 bg-neutral-300",
        )}
      />
    </button>
  );
}

function Row({ label, desc, children }: { label: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-5 py-4">
      <div className="min-w-0">
        <p className="text-[15px] font-medium text-white">{label}</p>
        {desc ? <p className="mt-0.5 text-[13px] leading-snug text-neutral-500">{desc}</p> : null}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function SelectPill({
  value,
  onChange,
  options,
  label,
  disabled = false,
}: {
  value: string;
  onChange: (v: string) => void;
  options: Array<{ value: string; label: string }>;
  label: string;
  disabled?: boolean;
}) {
  return (
    <label className={cn("relative block", disabled && "pointer-events-none opacity-40")}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 appearance-none rounded-xl border border-white/10 bg-white/[0.05] pl-3.5 pr-9 text-[14px] font-medium text-white outline-none transition hover:border-white/25 focus:border-white/40 [&>option]:bg-neutral-900"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400" />
    </label>
  );
}

export function SettingsClient() {
  const { user, signOut } = useAuth();
  const settings = useSettings();
  const [tab, setTab] = useState<Tab>("playback");
  const [serverUrl, setServerUrl] = useState<string | null>(null);
  const [tmdbKey, setTmdbKey] = useState<string | null>(null);
  const [geminiKey, setGeminiKey] = useState<string | null>(null);

  const layout: HomeSectionSetting[] = HOME_SECTIONS.map(
    (s) => settings.homeLayout.find((x) => x.id === s.id) ?? { id: s.id, hidden: false },
  );

  const moveSection = (index: number, dir: -1 | 1) => {
    const next = [...layout];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    updateSettings({ homeLayout: next });
  };

  const toggleSection = (id: string) => {
    updateSettings({
      homeLayout: layout.map((s) => (s.id === id ? { ...s, hidden: !s.hidden } : s)),
    });
  };

  const clearHistory = () => {
    try {
      window.localStorage.removeItem("nocturne:progress:v1");
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event(PROGRESS_EVENT));
    toast.success("Watch history cleared", {
      description: "Continue watching is empty now.",
      action: {
        label: "Undo",
        onClick: () => toast("History restore needs the TV sync_backup — coming with accounts."),
      },
    });
  };

  const doReset = () => {
    resetSettings();
    toast.success("Settings reset", { description: "Defaults restored. You can undo by re-picking your options." });
  };

  const openSignIn = () => window.dispatchEvent(new CustomEvent("nocturne:open-signin"));

  return (
    <div className="mx-auto w-full max-w-[860px] px-5 font-ui">
      <h1 className="flex items-center gap-3 text-[36px] font-extrabold tracking-tight text-white sm:text-[42px]">
        <SettingsIcon size={34} className="text-white" aria-hidden />
        Settings
      </h1>

      {/* Account card */}
      <div className="mt-8 flex flex-wrap items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5">
        {user ? (
          <PersonAvatar name={user.name} className="h-12 w-12 text-[15px]" />
        ) : (
          <span className="grid h-12 w-12 place-items-center rounded-[10px] bg-white/[0.07] text-neutral-300">
            <UserRound size={20} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-semibold text-white">{user ? user.name : "Not signed in"}</p>
          <p className="truncate text-[13px] text-neutral-500">
            {user ? `@${user.email.split("@")[0]} · saved on this device` : "Saved on this device only. Sign in to sync"}
          </p>
        </div>
        {user ? (
          <button
            type="button"
            onClick={() => {
              signOut();
              toast("Signed out");
            }}
            className="h-10 rounded-[10px] border border-white/20 px-5 text-[13.5px] font-semibold text-white transition hover:border-white/50 active:scale-[0.98]"
          >
            Sign out
          </button>
        ) : (
          <button
            type="button"
            onClick={openSignIn}
            className="h-10 rounded-[10px] bg-white px-5 text-[13.5px] font-semibold text-black transition hover:bg-white/85 active:scale-[0.98]"
          >
            Sign in
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="no-scrollbar mt-5 flex gap-1 overflow-x-auto rounded-[10px] border border-white/[0.08] bg-black/50 p-1" role="tablist" aria-label="Settings sections">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.value;
          return (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.value)}
              className={cn(
                "inline-flex h-10 shrink-0 items-center gap-2 rounded-[10px] px-4 text-[14px] font-medium transition duration-200",
                active ? "bg-white/[0.14] text-white" : "text-white/55 hover:text-white",
              )}
            >
              <Icon size={16} />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "playback" && (
        <section className="fade-up mt-5 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-5 py-2 sm:px-6" aria-label="Playback">
          <h2 className="pt-4 text-[20px] font-semibold text-white">Playback</h2>
          <p className="text-[13px] text-neutral-500">Configure your video player preferences</p>
          <div className="divide-y divide-white/[0.07]">
            <Row label="Preferred Quality" desc="Default video quality when available">
              <SelectPill
                label="Preferred quality"
                value={settings.quality}
                onChange={(v) => updateSettings({ quality: v })}
                options={["Auto", "2160p · 4K", "1440p", "1080p", "720p", "480p"].map((q) => ({ value: q, label: q }))}
              />
            </Row>
            <Row label="Seek Time" desc="Seconds to skip forwards or backwards">
              <SelectPill
                label="Seek time"
                value={String(settings.seekTime)}
                onChange={(v) => updateSettings({ seekTime: Number(v) })}
                options={[5, 10, 15, 30].map((s) => ({ value: String(s), label: `${s} seconds` }))}
              />
            </Row>
            <Row label="Auto Next Episode" desc="Automatically play the next episode when one ends">
              <SwitchBtn label="Auto next episode" checked={settings.autoNext} onChange={(v) => updateSettings({ autoNext: v })} />
            </Row>
            <Row label="Disable Advertisements" desc="Remove advertisements">
              <SwitchBtn label="Disable advertisements" checked={settings.disableAds} onChange={(v) => updateSettings({ disableAds: v })} />
            </Row>
            <Row label="Skip Intro Automatically" desc="Automatically skip intro sequences when detected">
              <SwitchBtn label="Skip intro automatically" checked={settings.skipIntro} onChange={(v) => updateSettings({ skipIntro: v })} />
            </Row>
            <Row label="Prefer Fastest Server" desc="Try the fastest server (Vela) first for quicker starts; others are used automatically if it's unavailable">
              <SwitchBtn label="Prefer fastest server" checked={settings.prioritizeServer} onChange={(v) => updateSettings({ prioritizeServer: v })} />
            </Row>
          </div>
        </section>
      )}

      {tab === "appearance" && (
        <section className="fade-up mt-5 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-5 py-2 sm:px-6" aria-label="Appearance">
          <h2 className="pt-4 text-[20px] font-semibold text-white">Appearance</h2>
          <p className="text-[13px] text-neutral-500">Configure visual effects and appearance</p>
          <div className="divide-y divide-white/[0.07]">
            <div className="py-4">
              <p className="text-[15px] font-medium text-white">Accent Color</p>
              <p className="mt-0.5 text-[13px] text-neutral-500">Personalize the highlight color across the interface</p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                {ACCENTS.map((a) => (
                  <button
                    key={a.hex}
                    type="button"
                    title={a.name}
                    aria-label={`${a.name} accent`}
                    aria-pressed={settings.accent === a.hex}
                    onClick={() => updateSettings({ accent: a.hex })}
                    className={cn(
                      "h-9 w-9 rounded-[10px] transition duration-200 hover:scale-110 active:scale-95",
                      settings.accent === a.hex && "ring-2 ring-white ring-offset-2 ring-offset-black",
                    )}
                    style={{ backgroundColor: a.hex }}
                  />
                ))}
                <label
                  className="relative grid h-9 w-9 cursor-pointer place-items-center rounded-[10px] transition hover:scale-110"
                  style={{ background: "conic-gradient(#f87171,#fbbf24,#4ade80,#22d3ee,#a78bfa,#f472b6,#f87171)" }}
                  title="Custom color"
                >
                  <span className="sr-only">Custom accent color</span>
                  <input
                    type="color"
                    value={settings.accent}
                    onChange={(e) => updateSettings({ accent: e.target.value })}
                    className="absolute inset-0 cursor-pointer opacity-0"
                  />
                </label>
                <span className="ml-1 font-mono text-[12.5px] uppercase text-neutral-400">{settings.accent}</span>
              </div>
            </div>
            <Row label="Hide Watched Content" desc="Dim movies and shows you've already completed in browse collections">
              <SwitchBtn label="Hide watched content" checked={settings.hideWatched} onChange={(v) => updateSettings({ hideWatched: v })} />
            </Row>
            <Row label="Spoiler Mode" desc="Hide episode thumbnails, descriptions, and plot details across the entire app">
              <SwitchBtn label="Spoiler mode" checked={settings.spoilerMode} onChange={(v) => updateSettings({ spoilerMode: v })} />
            </Row>
            <Row label="Reduce Motion" desc="Disable animations and transitions across the interface">
              <SwitchBtn label="Reduce motion" checked={settings.reduceMotion} onChange={(v) => updateSettings({ reduceMotion: v })} />
            </Row>
            <Row label="Seasonal Theme" desc="A seasonal look for the interface. Never applied to the player.">
              <SelectPill
                label="Seasonal theme"
                value={settings.seasonalTheme}
                onChange={(v) => updateSettings({ seasonalTheme: v })}
                options={["Auto", "Off", "Christmas", "Halloween"].map((v) => ({ value: v, label: v }))}
              />
            </Row>
            <Row label="Snowfall" desc="Light falling snow behind the page while the seasonal theme is on">
              <SwitchBtn label="Snowfall" checked={settings.snowfall} onChange={(v) => updateSettings({ snowfall: v })} />
            </Row>
            <Row label="New Episode Notifications" desc="Show the bell indicator when watchlist shows have new episodes">
              <SwitchBtn label="New episode notifications" checked={settings.episodeNotifications} onChange={(v) => updateSettings({ episodeNotifications: v })} />
            </Row>
            <Row label="Liquid Glass Effect" desc="Enable if available and supported on your device">
              <SwitchBtn label="Liquid glass effect" checked={settings.liquidGlass} onChange={(v) => updateSettings({ liquidGlass: v })} />
            </Row>
          </div>
        </section>
      )}

      {tab === "layout" && (
        <section className="fade-up mt-5 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-5 py-2 sm:px-6" aria-label="Home layout">
          <h2 className="pt-4 text-[20px] font-semibold text-white">Home Layout</h2>
          <p className="text-[13px] text-neutral-500">Reorder and show/hide sections on your home page</p>
          <ul className="divide-y divide-white/[0.07] py-2">
            {layout.map((section, index) => {
              const meta = HOME_SECTIONS.find((s) => s.id === section.id);
              return (
                <li key={section.id} className={cn("flex items-center gap-3 py-3", section.hidden && "opacity-45")}>
                  <GripVertical size={17} className="shrink-0 text-neutral-600" aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-[14.5px] font-medium text-white">{meta?.label ?? section.id}</span>
                  <button
                    type="button"
                    onClick={() => moveSection(index, -1)}
                    disabled={index === 0}
                    aria-label={`Move ${meta?.label} up`}
                    className="grid h-8 w-8 place-items-center rounded-[10px] text-neutral-400 transition hover:bg-white/[0.07] hover:text-white disabled:opacity-25"
                  >
                    <ChevronUp size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(index, 1)}
                    disabled={index === layout.length - 1}
                    aria-label={`Move ${meta?.label} down`}
                    className="grid h-8 w-8 place-items-center rounded-[10px] text-neutral-400 transition hover:bg-white/[0.07] hover:text-white disabled:opacity-25"
                  >
                    <ChevronDown size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSection(section.id)}
                    aria-pressed={!section.hidden}
                    aria-label={`${section.hidden ? "Show" : "Hide"} ${meta?.label}`}
                    className="grid h-8 w-8 place-items-center rounded-[10px] text-neutral-300 transition hover:bg-white/[0.07] hover:text-white"
                  >
                    {section.hidden ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {tab === "subtitles" && (
        <section className="fade-up mt-5 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-5 py-2 sm:px-6" aria-label="Subtitles">
          <h2 className="pt-4 text-[20px] font-semibold text-white">Subtitles</h2>
          <p className="text-[13px] text-neutral-500">Configure subtitle preferences</p>
          <div className="divide-y divide-white/[0.07]">
            <Row label="Enable Subtitles" desc="Show subtitles by default when available">
              <SwitchBtn label="Enable subtitles" checked={settings.subtitlesEnabled} onChange={(v) => updateSettings({ subtitlesEnabled: v })} />
            </Row>
            <Row label="Preferred Language" desc="Default subtitle language">
              <SelectPill
                label="Preferred subtitle language"
                value={settings.subtitleLang}
                disabled={!settings.subtitlesEnabled}
                onChange={(v) => updateSettings({ subtitleLang: v })}
                options={["English", "Hindi", "Spanish", "French", "German", "Japanese", "Korean", "Portuguese"].map((v) => ({
                  value: v,
                  label: v,
                }))}
              />
            </Row>
          </div>
        </section>
      )}

      {tab === "integrations" && (
        <section className="fade-up mt-5 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-5 py-2 sm:px-6" aria-label="Integrations">
          <h2 className="pt-4 text-[20px] font-semibold text-white">Integrations</h2>
          <p className="text-[13px] text-neutral-500">Connect external services to enhance your experience</p>
          <div className="flex flex-col gap-5 py-5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="settings-server" className="text-[15px] font-medium text-white">Streaming Server URL</label>
              <p className="text-[13px] text-neutral-500">Your playing server base URL (used once streaming is wired in)</p>
              <input
                id="settings-server"
                type="url"
                defaultValue={settings.serverUrl}
                onChange={(e) => setServerUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
                onBlur={() => {
                  if (serverUrl !== null) {
                    updateSettings({ serverUrl: serverUrl.trim().replace(/\/+$/, "") });
                    toast.success("Server URL saved");
                  }
                }}
                placeholder="https://your-server.example.com"
                className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.05] px-3.5 text-[14px] text-white placeholder:text-neutral-500 outline-none transition focus:border-white/35"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="settings-tmdb" className="text-[15px] font-medium text-white">Server API Key</label>
              <p className="text-[13px] text-neutral-500">Refreshes posters, cast and ratings automatically when set</p>
              <input
                id="settings-tmdb"
                type="password"
                defaultValue={settings.tmdbKey}
                onChange={(e) => setTmdbKey(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
                onBlur={() => {
                  if (tmdbKey !== null) {
                    updateSettings({ tmdbKey });
                    toast.success("API key saved");
                  }
                }}
                placeholder="Paste your API key"
                autoComplete="off"
                className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.05] px-3.5 text-[14px] text-white placeholder:text-neutral-500 outline-none transition focus:border-white/35"
              />
              <p className="text-[12px] text-neutral-600">Saved on this device only.</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="settings-gemini" className="text-[15px] font-medium text-white">Gemini API Key</label>
              <p className="text-[13px] text-neutral-500">Powers Ariia&rsquo;s plot understanding in AI Search and For You. Without it, on-device matching is used.</p>
              <input
                id="settings-gemini"
                type="password"
                defaultValue={settings.geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
                onBlur={() => {
                  if (geminiKey !== null) {
                    updateSettings({ geminiKey });
                    toast.success("Gemini key saved");
                  }
                }}
                placeholder="Paste your Gemini API key"
                autoComplete="off"
                className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.05] px-3.5 text-[14px] text-white placeholder:text-neutral-500 outline-none transition focus:border-white/35"
              />
              <p className="text-[12px] text-neutral-600">Sent only to our own server with your AI requests. Saved on this device.</p>
            </div>
          </div>
        </section>
      )}

      {tab === "reset" && (
        <section className="fade-up mt-5 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-5 py-2 sm:px-6" aria-label="Reset">
          <h2 className="pt-4 text-[20px] font-semibold text-white">Reset</h2>
          <p className="text-[13px] text-neutral-500">Start fresh. Both can be undone right after.</p>
          <div className="divide-y divide-white/[0.07]">
            <Row label="Clear watch history" desc="Removes everything you've watched, which also empties Continue watching">
              <button
                type="button"
                onClick={clearHistory}
                className="h-10 rounded-[10px] border border-white/15 px-4 text-[13px] font-semibold text-white transition hover:border-red-400/60 hover:text-red-300 active:scale-[0.98]"
              >
                Clear history
              </button>
            </Row>
            <Row label="Reset settings" desc="Puts every setting on this page back to its default">
              <button
                type="button"
                onClick={doReset}
                className="h-10 rounded-[10px] border border-white/15 px-4 text-[13px] font-semibold text-white transition hover:border-red-400/60 hover:text-red-300 active:scale-[0.98]"
              >
                Reset settings
              </button>
            </Row>
          </div>
        </section>
      )}

      <p className="py-8 text-center text-[12.5px] text-neutral-600">Settings are saved automatically</p>
    </div>
  );
}
