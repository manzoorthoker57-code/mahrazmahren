export type ToastType = "success" | "error" | "info" | "warning";

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
  durationMs: number;
}

type ToastListener = (toasts: ToastItem[]) => void;

const listeners = new Set<ToastListener>();
let activeToasts: ToastItem[] = [];

function emit() {
  listeners.forEach((listener) => listener([...activeToasts]));
}

export function subscribeToasts(listener: ToastListener): () => void {
  listeners.add(listener);
  listener([...activeToasts]);
  return () => {
    listeners.delete(listener);
  };
}

export function dismissToast(id: string) {
  activeToasts = activeToasts.filter((item) => item.id !== id);
  emit();
}

export function pushToast(type: ToastType, message: string, durationMs = 4500): string {
  const cleanMessage = message.trim();
  if (!cleanMessage) return "";

  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const nextToast: ToastItem = { id, type, message: cleanMessage, durationMs };

  // Keep at most 4 stacked toasts so the viewport never crowds
  activeToasts = [...activeToasts.slice(-3), nextToast];
  emit();

  if (typeof window !== "undefined" && durationMs > 0) {
    window.setTimeout(() => {
      dismissToast(id);
    }, durationMs);
  }

  return id;
}

export const toast = {
  success: (message: string, durationMs?: number) => pushToast("success", message, durationMs),
  error: (message: string, durationMs?: number) => pushToast("error", message, durationMs ?? 5500),
  info: (message: string, durationMs?: number) => pushToast("info", message, durationMs),
  warning: (message: string, durationMs?: number) => pushToast("warning", message, durationMs),
  dismiss: dismissToast,
};
