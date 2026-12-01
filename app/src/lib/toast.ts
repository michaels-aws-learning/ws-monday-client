import { Toast } from "@base-ui/react/toast";

/** App-wide toast queue. Rendered by `<Toaster />` (mounted once in main.tsx). */
export const toastManager = Toast.createToastManager();

export type ToastKind = "success" | "error" | "info";

type ToastOptions = {
  title: string;
  description?: string;
  /** Milliseconds before it closes on its own. */
  timeout?: number;
};

/** Success/info toasts stay 8s; errors stay 10s so there's time to read them. */
const DEFAULT_TIMEOUT: Record<ToastKind, number> = { success: 8_000, info: 8_000, error: 10_000 };

const show = (type: ToastKind, { title, description, timeout }: ToastOptions) =>
  toastManager.add({
    type,
    title,
    description,
    timeout: timeout ?? DEFAULT_TIMEOUT[type],
    // Errors are announced immediately by screen readers.
    priority: type === "error" ? "high" : "low",
  });

export const toast = {
  success: (options: ToastOptions) => show("success", options),
  error: (options: ToastOptions) => show("error", options),
  info: (options: ToastOptions) => show("info", options),
};
