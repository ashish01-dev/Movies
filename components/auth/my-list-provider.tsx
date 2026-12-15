"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { readWatchlist, writeWatchlist } from "@/lib/watchlist";

interface MyListContextValue {
  ids: string[];
  hydrated: boolean;
  has: (slug: string) => boolean;
  toggle: (slug: string) => void;
}

const MyListContext = createContext<MyListContextValue | null>(null);

export function MyListProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setIds(readWatchlist());
    setHydrated(true);
  }, []);

  useEffect(() => {
    const sync = () => setIds(readWatchlist());
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const toggle = useCallback((slug: string) => {
    setIds((previous) => {
      const next = previous.includes(slug)
        ? previous.filter((item) => item !== slug)
        : [...previous, slug];
      writeWatchlist(next);
      return next;
    });
  }, []);

  const has = useCallback((slug: string) => ids.includes(slug), [ids]);

  const value = useMemo(
    () => ({ ids, hydrated, has, toggle }),
    [ids, hydrated, has, toggle],
  );

  return <MyListContext.Provider value={value}>{children}</MyListContext.Provider>;
}

export function useMyList() {
  const context = useContext(MyListContext);
  if (!context) throw new Error("useMyList must be used inside MyListProvider");
  return context;
}
