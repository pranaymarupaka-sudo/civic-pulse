import { createContext, useCallback, useContext, useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

export const ToastContext = createContext(null);

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'info', duration = 3800) => {
      const id = `toast-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      setToasts((prev) => [...prev.slice(-4), { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
      return id;
    },
    [removeToast]
  );

  const value = useMemo(
    () => ({
      addToast,
      removeToast,
      success: (msg) => addToast(msg, 'success'),
      error: (msg) => addToast(msg, 'error', 5000),
      warning: (msg) => addToast(msg, 'warning'),
      info: (msg) => addToast(msg, 'info'),
    }),
    [addToast, removeToast]
  );

  const toastRoot = typeof document !== 'undefined' ? document.getElementById('toast-root') : null;

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toastRoot &&
        toasts.length > 0 &&
        createPortal(
          <div className="toast-container" role="region" aria-label="Notifications" aria-live="polite">
            {toasts.map((toast) => {
              const Icon = ICONS[toast.type] || Info;
              return (
                <div key={toast.id} className={`toast toast-${toast.type}`} role="status">
                  <Icon
                    size={18}
                    style={{
                      flexShrink: 0,
                      marginTop: 2,
                      color:
                        toast.type === 'success'
                          ? 'var(--color-success)'
                          : toast.type === 'error'
                            ? 'var(--color-danger)'
                            : toast.type === 'warning'
                              ? 'var(--color-warning)'
                              : 'var(--color-info)',
                    }}
                  />
                  <span style={{ flex: 1, fontSize: '0.875rem', fontWeight: 500 }}>
                    {toast.message}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeToast(toast.id)}
                    aria-label="Dismiss notification"
                    className="btn-ghost"
                    style={{ padding: 2, borderRadius: 4, border: 'none' }}
                  >
                    <X size={15} />
                  </button>
                </div>
              );
            })}
          </div>,
          toastRoot
        )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
