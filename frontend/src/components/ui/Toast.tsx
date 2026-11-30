import { AlertTriangle, Check } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";

interface ToastItem {
  id: number;
  message: string;
  error: boolean;
}

const ToastContext = createContext<(message: string, options?: { error?: boolean }) => void>(() => {});

export function ToastHost({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const next = useRef(1);

  const show = useCallback((message: string, options?: { error?: boolean }) => {
    const id = next.current++;
    setItems((list) => [...list.slice(-2), { id, message, error: !!options?.error }]);
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), options?.error ? 6000 : 4000);
  }, []);

  const value = useMemo(() => show, [show]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast${t.error ? " error" : ""}`} role={t.error ? "alert" : undefined}>
            {t.error ? (
              <AlertTriangle className="ico" aria-hidden="true" />
            ) : (
              <Check className="ico" aria-hidden="true" />
            )}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
