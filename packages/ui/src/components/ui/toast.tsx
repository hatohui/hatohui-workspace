'use client';

import * as React from 'react';
import { CheckCircle2, Info, Loader2, TriangleAlert, X } from 'lucide-react';
import { cn } from '../../lib/utils';

type ToastVariant = 'success' | 'error' | 'info' | 'loading';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

interface ToastRecord {
  id: number;
  message: string;
  variant: ToastVariant;
  progress?: number;
  action?: ToastAction;
}

interface ToastApi {
  success: (message: string, action?: ToastAction) => number;
  error: (message: string) => number;
  info: (message: string) => number;
  loading: (message: string, progress?: number) => number;
  update: (
    id: number,
    message: string,
    variant?: ToastVariant,
    progress?: number,
  ) => void;
  dismiss: (id: number) => void;
}

const ToastContext = React.createContext<ToastApi | null>(null);

const AUTO_DISMISS_MS = 4000;

const clampProgress = (value?: number) =>
  value === undefined ? undefined : Math.min(1, Math.max(0, value));

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastRecord[]>([]);
  const timers = React.useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = React.useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const scheduleDismiss = React.useCallback(
    (id: number) => {
      const existing = timers.current.get(id);
      if (existing) clearTimeout(existing);
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), AUTO_DISMISS_MS),
      );
    },
    [dismiss],
  );

  const push = React.useCallback(
    (
      message: string,
      variant: ToastVariant,
      progress?: number,
      action?: ToastAction,
    ) => {
      const id = Date.now() + Math.random();
      const nextProgress =
        variant === 'loading' ? clampProgress(progress) : undefined;
      setToasts((current) => [
        ...current,
        { id, message, variant, progress: nextProgress, action },
      ]);
      if (variant !== 'loading') {
        scheduleDismiss(id);
      }
      return id;
    },
    [scheduleDismiss],
  );

  const update = React.useCallback(
    (
      id: number,
      message: string,
      variant?: ToastVariant,
      progress?: number,
    ) => {
      setToasts((current) =>
        current.map((toast) => {
          if (toast.id !== id) return toast;
          const nextVariant = variant ?? toast.variant;
          const nextProgress =
            nextVariant === 'loading'
              ? progress !== undefined
                ? clampProgress(progress)
                : toast.progress
              : undefined;
          return {
            ...toast,
            message,
            variant: nextVariant,
            progress: nextProgress,
          };
        }),
      );
      if (variant && variant !== 'loading') {
        scheduleDismiss(id);
      }
    },
    [scheduleDismiss],
  );

  React.useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => clearTimeout(timer));
  }, []);

  const api = React.useMemo<ToastApi>(
    () => ({
      success: (message, action) => push(message, 'success', undefined, action),
      error: (message) => push(message, 'error'),
      info: (message) => push(message, 'info'),
      loading: (message, progress) => push(message, 'loading', progress),
      update,
      dismiss,
    }),
    [dismiss, push, update],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 p-4 sm:items-end"
        role="region"
        aria-label="Notifications"
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

const VARIANT_ICON = {
  success: CheckCircle2,
  error: TriangleAlert,
  info: Info,
  loading: Loader2,
} as const;

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastRecord;
  onDismiss: (id: number) => void;
}) {
  const Icon = VARIANT_ICON[toast.variant];
  const percent =
    toast.progress !== undefined ? Math.round(toast.progress * 100) : undefined;
  return (
    <div
      role={toast.variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-lg border border-border bg-popover px-4 py-3 text-sm text-popover-foreground shadow-md',
        'motion-safe:animate-in motion-safe:slide-in-from-bottom-2 motion-safe:fade-in motion-safe:duration-200',
      )}
    >
      <Icon
        className={cn(
          'mt-0.5 size-4 shrink-0',
          toast.variant === 'success' && 'text-primary',
          toast.variant === 'error' && 'text-destructive',
          toast.variant === 'info' && 'text-muted-foreground',
          toast.variant === 'loading' &&
            'animate-spin text-primary motion-reduce:animate-none',
        )}
        aria-hidden
      />
      <span className="flex-1 leading-snug">{toast.message}</span>
      {toast.action && (
        <button
          type="button"
          onClick={() => {
            toast.action?.onClick();
            onDismiss(toast.id);
          }}
          className="-my-1 shrink-0 cursor-pointer rounded-sm px-1 py-1 font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
        >
          {toast.action.label}
        </button>
      )}
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => onDismiss(toast.id)}
        className="-mr-1 shrink-0 cursor-pointer rounded-sm text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground motion-reduce:transition-none"
      >
        <X className="size-4" />
      </button>
      {toast.variant === 'loading' && percent !== undefined && (
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="absolute inset-x-0 bottom-0 h-1 bg-primary/15"
        >
          <div
            className="h-full bg-primary transition-[width] duration-300 ease-out motion-reduce:transition-none"
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </div>
  );
}

export function useToast(): ToastApi {
  const context = React.useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
