import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

interface ToastAction {
  label: string;
  run: () => void;
}
interface ToastMessage {
  key: number;
  text: string;
  isError: boolean;
  action?: ToastAction;
}

const ToastContext = createContext<{
  success: (text: string, action?: ToastAction) => void;
  error: (text: string, action?: ToastAction) => void;
} | null>(null);

export function useToast() {
  const toast = useContext(ToastContext);
  if (!toast) throw new Error('useToast must be used inside ToastProvider');
  return toast;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<ToastMessage | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const show = useCallback(
    (isError: boolean) => (text: string, action?: ToastAction) =>
      setMessage({ key: Date.now() + Math.random(), text, isError, action }),
    [],
  );
  const [api] = useState(() => ({ success: show(false), error: show(true) }));

  useEffect(() => {
    if (!message) return;
    // As a popover it sits above an open sheet. Re-showing moves it back to the top.
    ref.current?.hidePopover?.();
    ref.current?.showPopover?.();
    const timer = setTimeout(() => setMessage(null), message.action ? 7000 : 3000);
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      {message && (
        <div
          ref={ref}
          popover="manual"
          role={message.isError ? 'alert' : 'status'}
          className={`fixed inset-x-4 top-[calc(1rem+env(safe-area-inset-top))] bottom-auto mx-auto w-auto max-w-sm rounded-2xl px-4 py-1 text-white shadow-lg ${
            message.isError ? 'bg-red-700' : 'bg-violet-950'
          }`}
        >
          <div className="flex min-h-11 items-center justify-between gap-3 text-sm font-medium">
            <span className="min-w-0 break-words">{message.text}</span>
            {message.action && (
              <button
                type="button"
                className="min-h-11 shrink-0 px-2 font-bold underline"
                onClick={() => {
                  message.action?.run();
                  setMessage(null);
                }}
              >
                {message.action.label}
              </button>
            )}
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}
