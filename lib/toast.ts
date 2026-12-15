/**
 * Tiny toast bus — replaces the glass toaster on every page so the WebGL
 * engine only loads for the profile/search/trailer dialogs, on demand.
 * API-compatible with the calls already used across the app:
 *   toast("Title", { description })
 *   toast.success("Title", { description, action: { label, onClick } })
 */
export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  description?: string;
  action?: ToastAction;
  duration?: number;
}

export interface ToastRecord extends ToastOptions {
  id: number;
  title: string;
}

type Listener = (toasts: ToastRecord[]) => void;

let nextId = 1;
let toasts: ToastRecord[] = [];
const listeners = new Set<Listener>();
const timers = new Map<number, number>();

function emit() {
  for (const fn of listeners) fn(toasts);
}

export function subscribeToasts(fn: Listener): () => void {
  listeners.add(fn);
  fn(toasts);
  return () => {
    listeners.delete(fn);
  };
}

export function dismissToast(id: number) {
  const timer = timers.get(id);
  if (timer) window.clearTimeout(timer);
  timers.delete(id);
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

function push(title: string, opts?: ToastOptions): number {
  const id = nextId++;
  toasts = [...toasts.slice(-2), { ...opts, id, title }];
  emit();
  const ms = opts?.duration ?? 3600;
  if (ms > 0) {
    const timer = window.setTimeout(() => dismissToast(id), ms);
    timers.set(id, timer);
  }
  return id;
}

export function toast(title: string, opts?: ToastOptions) {
  return push(title, opts);
}

toast.success = (title: string, opts?: ToastOptions) => push(title, opts);
toast.dismiss = dismissToast;
