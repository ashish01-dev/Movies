"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Compass, Folder, History, List, ListVideo, Play, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { FilmCard } from "@/components/cards/film-card";
import { useMyList } from "@/components/auth/my-list-provider";
import { clearProgress } from "@/lib/progress";
import { useContinueWatching } from "@/lib/use-progress";
import { toast } from "@/lib/toast";
import { formatClock } from "@/lib/format";
import { cn } from "@/lib/format";
import type { Film } from "@/lib/types";

type Tab = "watchlist" | "folders" | "history";

const FOLDERS_KEY = "nocturne:folders:v1";

interface FolderRec {
  id: string;
  name: string;
}

function loadFolders(): FolderRec[] {
  try {
    const raw = window.localStorage.getItem(FOLDERS_KEY);
    const parsed = raw ? (JSON.parse(raw) as FolderRec[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function Empty({ icon: Icon, title, sub }: { icon: typeof List; title: string; sub: string }) {
  return (
    <div className="flex flex-col items-center px-6 py-24 text-center">
      <Icon size={52} className="text-neutral-700" strokeWidth={1.4} />
      <h2 className="mt-5 text-[17px] font-semibold text-neutral-300">{title}</h2>
      <p className="mt-1.5 max-w-sm text-[13.5px] text-neutral-500">{sub}</p>
    </div>
  );
}

export function ListClient({ films }: { films: Film[] }) {
  const router = useRouter();
  const { ids, hydrated } = useMyList();
  const { entries } = useContinueWatching();
  const [tab, setTab] = useState<Tab>("watchlist");
  const [folders, setFolders] = useState<FolderRec[]>([]);
  const [creating, setCreating] = useState(false);
  const [folderName, setFolderName] = useState("");

  useEffect(() => {
    setFolders(loadFolders());
  }, []);

  const persistFolders = (next: FolderRec[]) => {
    setFolders(next);
    try {
      window.localStorage.setItem(FOLDERS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const createFolder = () => {
    const name = folderName.trim();
    if (!name) return;
    persistFolders([...folders, { id: `${Date.now()}`, name }]);
    setFolderName("");
    setCreating(false);
    toast.success("Folder created", { description: name });
  };

  const watchlist = ids
    .map((slug) => films.find((f) => f.slug === slug))
    .filter((f): f is Film => Boolean(f));

  const history = entries
    .map(([slug, entry]) => ({ film: films.find((f) => f.slug === slug), entry, slug }))
    .filter((x): x is { film: Film; entry: (typeof entries)[number][1]; slug: string } => Boolean(x.film));

  const tabs: Array<{ value: Tab | "discover"; label: string; icon: typeof List }> = [
    { value: "watchlist", label: "Watchlist", icon: ListVideo },
    { value: "folders", label: "Folders", icon: Folder },
    { value: "history", label: "History", icon: History },
    { value: "discover", label: "Discover", icon: Compass },
  ];

  return (
    <div className="shell relative isolate">
      <div aria-hidden className="pointer-events-none absolute -inset-x-10 -top-20 -z-10 h-[540px] overflow-hidden">
        <div className="absolute left-[-12%] top-0 h-[360px] w-[62%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(245,197,24,0.12),transparent_68%)] blur-3xl" />
        <div className="absolute right-[-12%] top-[100px] h-[330px] w-[50%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(97,107,180,0.12),transparent_70%)] blur-3xl" />
      </div>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brass/75">Your collection</p>
          <h1 className="mt-1.5 text-[34px] font-extrabold tracking-tight text-white sm:text-[44px]">My Lists</h1>
        </div>
        <p className="max-w-xs text-[12px] leading-relaxed text-white/40">Your saved titles and recent viewing, all in one place.</p>
      </header>

      <div className="no-scrollbar mt-7 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-white/[0.08] bg-black/25 p-1.5 backdrop-blur-xl" role="tablist" aria-label="My lists">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.value;
          return (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => (t.value === "discover" ? router.push("/discover") : setTab(t.value))}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-medium transition duration-200",
                active ? "bg-white text-[#101113] shadow-sm" : "text-neutral-400 hover:bg-white/[0.06] hover:text-white",
              )}
            >
              <Icon size={17} />
              {t.label}
              {t.value === "watchlist" && ids.length > 0 ? (
                <span className="rounded-[10px] bg-white/[0.12] px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                  {ids.length}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {tab === "watchlist" && (
        <div className="fade-up mt-9">
          {!hydrated ? null : watchlist.length === 0 ? (
            <Empty
              icon={List}
              title="Your watchlist is empty"
              sub="Add movies and series using the '+' icon on their cards."
            />
          ) : (
            <div className="grid grid-cols-2 gap-x-3.5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
              {watchlist.map((film) => (
                <FilmCard key={film.slug} film={film} />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "folders" && (
        <div className="fade-up mt-9">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[13.5px] text-neutral-500">
              {folders.length} folder{folders.length === 1 ? "" : "s"} · saved on this device
            </p>
            {creating ? (
              <form
                className="flex w-full flex-wrap items-center gap-2 sm:w-auto"
                onSubmit={(e) => {
                  e.preventDefault();
                  createFolder();
                }}
              >
                <input
                  autoFocus
                  value={folderName}
                  onChange={(e) => setFolderName(e.target.value)}
                  placeholder="Folder name"
                  aria-label="Folder name"
                  className="h-10 min-w-0 flex-1 rounded-[10px] border border-white/15 bg-white/[0.05] px-4 text-[13.5px] text-white placeholder:text-neutral-500 outline-none focus:border-white/35 sm:w-48 sm:flex-none"
                />
                <button type="submit" className="h-10 rounded-[10px] bg-white px-4 text-[13px] font-semibold text-black transition hover:bg-white/85">
                  Create
                </button>
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  aria-label="Cancel"
                  className="grid h-10 w-10 place-items-center rounded-[10px] border border-white/15 text-white/70 transition hover:text-white"
                >
                  <X size={15} />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setCreating(true)}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-white px-4 text-[13px] font-semibold text-black transition hover:bg-white/85 active:scale-[0.98]"
              >
                <Plus size={15} strokeWidth={2.5} /> New folder
              </button>
            )}
          </div>

          {folders.length === 0 && !creating ? (
            <Empty icon={Folder} title="No folders yet" sub="Create a folder to group your watchlist — favourites, weekend picks, anything." />
          ) : (
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {folders.map((folder) => (
                <div
                  key={folder.id}
                  className="group flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 transition hover:border-white/[0.16]"
                >
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-neutral-300">
                    <Folder size={21} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14.5px] font-medium text-white">{folder.name}</p>
                    <p className="text-[12px] text-neutral-500">0 movies · syncs with your account</p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete folder ${folder.name}`}
                    onClick={() => {
                      persistFolders(folders.filter((f) => f.id !== folder.id));
                      toast("Folder deleted", { description: folder.name });
                    }}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] text-neutral-500 transition hover:bg-white/[0.06] hover:text-red-400"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "history" && (
        <div className="fade-up mt-9">
          {history.length === 0 ? (
            <Empty icon={History} title="No watch history yet" sub="Titles you play will show up here so you can pick up where you left off." />
          ) : (
            <ul className="divide-y divide-white/[0.07]">
              {history.map(({ film, entry, slug }) => {
                const pct = Math.min(100, Math.round((entry.t / entry.d) * 100));
                return (
                  <li key={slug} className="group flex items-center gap-4 py-4">
                    <Link href={`/watch/${film.slug}`} className="relative h-[68px] w-[112px] shrink-0 overflow-hidden rounded-lg ring-1 ring-white/10">
                      <Image src={film.poster} alt="" fill sizes="112px" className="object-cover" />
                      <span className="absolute inset-0 grid place-items-center bg-black/35 opacity-0 transition group-hover:opacity-100">
                        <Play size={18} className="fill-white text-white" />
                      </span>
                      <span className="absolute inset-x-0 bottom-0 h-[3px] bg-white/25">
                        <span className="block h-full bg-white" style={{ width: `${pct}%` }} />
                      </span>
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={`/film/${film.slug}`} className="block truncate text-[15px] font-medium text-white hover:underline">
                        {film.title}
                      </Link>
                      <p className="mt-0.5 text-[12.5px] text-neutral-500">
                        {formatClock(entry.d - entry.t)} left · {pct}% watched
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${film.title} from history`}
                      onClick={() => {
                        clearProgress(slug);
                        toast("Removed from history", { description: film.title });
                      }}
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] text-neutral-500 transition hover:bg-white/[0.06] hover:text-red-400"
                    >
                      <Trash2 size={16} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
