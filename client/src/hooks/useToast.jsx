import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckCircle2, XCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const STYLES = {
  success: { icon: CheckCircle2, cls: 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700/60 dark:bg-emerald-900/40 dark:text-emerald-200' },
  error: { icon: XCircle, cls: 'border-red-300 bg-red-50 text-red-800 dark:border-red-700/60 dark:bg-red-900/40 dark:text-red-200' },
  info: { icon: Info, cls: 'border-brand-200 bg-brand-50 text-brand-800 dark:border-brand-700/60 dark:bg-brand-900/40 dark:text-brand-200' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const notify = useCallback(
    (message, type = 'info', ttl = 4500) => {
      const id = ++idRef.current;
      setToasts((list) => [...list, { id, message, type }]);
      setTimeout(() => dismiss(id), ttl);
    },
    [dismiss]
  );

  const value = useMemo(
    () => ({
      toast: notify,
      success: (m) => notify(m, 'success'),
      error: (m) => notify(m, 'error', 6000),
      info: (m) => notify(m, 'info'),
    }),
    [notify]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[100] flex flex-col items-center gap-2 px-3" role="status" aria-live="polite">
        {toasts.map(({ id, message, type }) => {
          const { icon: Icon, cls } = STYLES[type] || STYLES.info;
          return (
            <div key={id} className={`pointer-events-auto flex w-full max-w-md items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-lg ${cls}`}>
              <Icon className="mt-0.5 h-4.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="flex-1">{message}</span>
              <button onClick={() => dismiss(id)} className="opacity-60 hover:opacity-100" aria-label="Dismiss notification">
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
