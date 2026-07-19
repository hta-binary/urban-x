import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, XCircle, X, AlertCircle, Info } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'info' | 'warning';
interface Toast { id: number; message: string; variant: ToastVariant; }

const ToastContext = createContext<{
  show: (message: string, variant?: ToastVariant) => void;
  success: (m: string) => void;
  error: (m: string) => void;
  info: (m: string) => void;
}>({
  show: () => {}, success: () => {}, error: () => {}, info: () => {},
});

export const useToast = () => useContext(ToastContext);

let nextId = 1;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const remove = (id: number) => setToasts(t => t.filter(x => x.id !== id));

  const show = useCallback((message: string, variant: ToastVariant = 'info') => {
    const id = nextId++;
    setToasts(t => [...t, { id, message, variant }]);
    setTimeout(() => remove(id), 4500);
  }, []);

  const api = {
    show,
    success: (m: string) => show(m, 'success'),
    error:   (m: string) => show(m, 'error'),
    info:    (m: string) => show(m, 'info'),
  };

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="fixed top-4 right-4 z-[9999] space-y-2 pointer-events-none">
        {toasts.map(t => {
          const item: Toast = t;
          return <ToastItem key={item.id} toast={item} onClose={() => remove(item.id)} />;
        })}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItemWrapper({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  return <ToastItem toast={toast} onClose={onClose} />;
}

function ToastItem({ toast, onClose }: { toast: Toast; onClose: () => void; key?: number | string }) {
  const styles: Record<ToastVariant, { ring: string; bg: string; icon: any }> = {
    success: { ring: 'ring-emerald-200', bg: 'bg-emerald-50 text-emerald-900', icon: CheckCircle2 },
    error:   { ring: 'ring-red-200',     bg: 'bg-red-50 text-red-900',         icon: XCircle },
    info:    { ring: 'ring-sky-200',     bg: 'bg-sky-50 text-sky-900',         icon: Info },
    warning: { ring: 'ring-amber-200',   bg: 'bg-amber-50 text-amber-900',     icon: AlertCircle },
  };
  const s = styles[toast.variant];
  const Icon = s.icon;
  return (
    <div
      className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl shadow-lg ring-1 ${s.ring} ${s.bg} animate-in slide-in-from-right-4 min-w-[300px] max-w-md`}
      role="alert"
    >
      <Icon className="w-5 h-5 flex-shrink-0 mt-0.5" />
      <div className="flex-1 text-sm font-medium leading-snug">{toast.message}</div>
      <button onClick={onClose} className="opacity-60 hover:opacity-100">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
