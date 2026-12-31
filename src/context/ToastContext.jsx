import { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

let toastSeq = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info', duration = 4500) => {
      const id = ++toastSeq;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => {
          dismiss(id);
        }, duration);
      }
      return id;
    },
    [dismiss]
  );

  const toast = {
    success: (msg, duration) => showToast(msg, 'success', duration),
    error: (msg, duration) => showToast(msg, 'error', duration ?? 6000),
    info: (msg, duration) => showToast(msg, 'info', duration),
  };

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      {/* Toast Stack */}
      <div
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-6"
        aria-live="polite"
      >
        {toasts.map((item) => {
          const styles = {
            success: 'border-teal-200 bg-white text-slate-800 shadow-lg shadow-teal-900/10',
            error: 'border-red-200 bg-white text-slate-800 shadow-lg shadow-red-900/10',
            info: 'border-slate-200 bg-white text-slate-800 shadow-lg shadow-slate-900/10',
          };
          const icons = {
            success: <CheckCircle2 className="h-5 w-5 shrink-0 text-teal-600" />,
            error: <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />,
            info: <Info className="h-5 w-5 shrink-0 text-sky-600" />,
          };
          return (
            <div
              key={item.id}
              className={`animate-fade-up pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 text-sm ${styles[item.type] || styles.info}`}
              role="status"
            >
              {icons[item.type] || icons.info}
              <p className="flex-1 leading-snug font-medium">{item.message}</p>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="rounded-lg p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside a ToastProvider.');
  }
  return ctx;
}
