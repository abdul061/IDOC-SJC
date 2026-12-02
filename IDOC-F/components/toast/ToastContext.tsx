"use client";

import {
  createContext,
  useContext,
  useCallback,
  useState,
  useEffect,
  ReactNode,
} from "react";

export type ToastType = "success" | "error" | "info" | "warning";

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastContextType {
  toasts: Toast[];
  showToast: (toast: Omit<Toast, "id">) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

let toastId = 0;

export function ToastProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback(
    (toast: Omit<Toast, "id">) => {
      const id = `toast-${++toastId}`;
      const newToast: Toast = { ...toast, id };

      setToasts((prev) => [...prev, newToast]);

      // Auto-dismiss after duration
      const duration = toast.duration ?? 4000;
      if (duration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, duration);
      }

      return id;
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, showToast, dismissToast }}>
      {children}
      <ToastContainer />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  const typeConfig: Record<ToastType, { bg: string; icon: string; dot: string }> = {
    success: {
      bg: "bg-success/10 border-success/20",
      icon: "✓",
      dot: "bg-success",
    },
    error: {
      bg: "bg-danger/10 border-danger/20",
      icon: "✕",
      dot: "bg-danger",
    },
    info: {
      bg: "bg-primary/10 border-primary/20",
      icon: "i",
      dot: "bg-primary",
    },
    warning: {
      bg: "bg-amber-500/10 border-amber-500/20",
      icon: "!",
      dot: "bg-amber-500",
    },
  };

  return (
    <div
      className="fixed top-5 right-5 z-[100] flex flex-col gap-3 pointer-events-none"
      aria-label="Notifications"
    >
      {toasts.map((toast) => {
        const config = typeConfig[toast.type];
        return (
          <ToastItem
            key={toast.id}
            toast={toast}
            config={config}
            onDismiss={() => dismissToast(toast.id)}
          />
        );
      })}
    </div>
  );
}

function ToastItem({
  toast,
  config,
  onDismiss,
}: {
  toast: Toast;
  config: { bg: string; icon: string; dot: string };
  onDismiss: () => void;
}) {
  return (
    <div
      className={`
        pointer-events-auto
        flex items-start gap-3
        rounded-2xl
        border
        p-4
        shadow-2xl
        animate-in
        duration-300
        ${config.bg}
        ${toast.type === "success"
          ? "border-success/20 text-success"
          : toast.type === "error"
          ? "border-danger/20 text-danger"
          : toast.type === "warning"
          ? "border-amber-500/20 text-amber-500"
          : "border-primary/20 text-primary"}

        dark:border-black/[0.3]
        dark:bg-surface
        dark:text-foreground
      `}
    >
      <div className="mt-0.5 flex shrink-0 items-center justify-center h-6 w-6 rounded-full ${config.dot}">
        <span className="text-[10px] font-bold">{config.icon}</span>
      </div>

      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-semibold leading-tight">{toast.title}</h4>
        {toast.message && (
          <p className="mt-1 text-[10px] leading-5 opacity-90">
            {toast.message}
          </p>
        )}
      </div>

      <button
        onClick={onDismiss}
        className="shrink-0 rounded-md p-1.5 opacity-60 hover:opacity-100 transition"
        aria-label="Dismiss"
      >
        <span className="text-[10px]">✕</span>
      </button>
    </div>
  );
}
