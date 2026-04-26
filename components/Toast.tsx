"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";

type ToastKind = "ok" | "err" | "info";
type Toast = { id: number; text: string; kind: ToastKind };

const ToastCtx = createContext<{
  show: (text: string, kind?: ToastKind) => void;
}>({ show: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);

  const show = useCallback((text: string, kind: ToastKind = "ok") => {
    const id = ++seq.current;
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 2400);
  }, []);

  return (
    <ToastCtx.Provider value={{ show }}>
      {children}
      <div
        className="fixed inset-x-0 bottom-5 z-50 flex flex-col items-center gap-2 px-4 pointer-events-none"
        aria-live="polite"
        aria-atomic="true"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={
              "pointer-events-auto rounded-xl border px-4 py-2.5 text-sm shadow-lg bg-white/95 backdrop-blur " +
              "flex items-center gap-2.5 min-w-[220px] max-w-sm " +
              "animate-[toast-in_0.22s_ease-out] " +
              (t.kind === "ok"
                ? "border-neutral-200 text-neutral-800"
                : t.kind === "err"
                ? "border-red-200 text-red-800 bg-red-50/95"
                : "border-neutral-200 text-neutral-800")
            }
          >
            <span
              className={
                "w-2 h-2 rounded-full shrink-0 " +
                (t.kind === "ok"
                  ? "bg-accent"
                  : t.kind === "err"
                  ? "bg-red-500"
                  : "bg-neutral-500")
              }
            />
            <span className="flex-1">{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  return useContext(ToastCtx);
}
