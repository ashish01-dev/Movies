"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo } from "react";
import type { SearchItem } from "@/lib/types";

interface SearchPaletteContextValue {
  open: () => void;
  close: () => void;
  isOpen: boolean;
  films: SearchItem[];
}

/**
 * Search is a page now (/search, Shuttle-style). This context keeps the
 * old open() API for the header/keyboard shortcut: it simply navigates.
 * Keeping the dialog out of the provider keeps its glass engine out of
 * the initial bundle on every page.
 */
const SearchPaletteContext = createContext<SearchPaletteContextValue | null>(null);

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" ||
    target.isContentEditable
  );
}

export function SearchProvider({
  films,
  children,
}: {
  films: SearchItem[];
  children: React.ReactNode;
}) {
  const router = useRouter();

  const open = useCallback(() => router.push("/search"), [router]);
  const close = useCallback(() => undefined, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        router.push("/search");
        return;
      }
      if (event.key === "/" && !isTypingTarget(event.target)) {
        event.preventDefault();
        router.push("/search");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  const value = useMemo(() => ({ open, close, isOpen: false, films }), [open, close, films]);

  return <SearchPaletteContext.Provider value={value}>{children}</SearchPaletteContext.Provider>;
}

export function useSearchPalette() {
  const context = useContext(SearchPaletteContext);
  if (!context) throw new Error("useSearchPalette must be used inside SearchProvider");
  return context;
}
