"use client";

import { CheckCircle2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { dismissToast, subscribeToasts, type ToastRecord } from "@/lib/toast";

/** Minimal solid toaster (bottom-right). No blur, no canvas — paints once. */
export function Toaster() {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);

  useEffect(() => subscribeToasts(setToasts), []);

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-[84px] right-4 z-[120] flex w-[min(340px,calc(100vw-2rem))] flex-col gap-2 lg:bottom-6" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="fade-up pointer-events-auto flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#111] px-4 py-3 shadow-[0_20px_50px_-16px_rgba(0,0,0,0.9)]"
        >
          <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-400" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold leading-snug text-white">{t.title}</p>
            {t.description ? <p className="mt-0.5 text-[12px] leading-snug text-neutral-400">{t.description}</p> : null}
            {t.action ? (
              <button
                type="button"
                onClick={() => {
                  t.action?.onClick();
                  dismissToast(t.id);
                }}
                className="mt-1.5 text-[12px] font-semibold text-sky-300 underline-offset-2 hover:underline"
              >
                {t.action.label}
              </button>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
            className="shrink-0 rounded-[10px] p-0.5 text-neutral-500 transition hover:text-white"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
