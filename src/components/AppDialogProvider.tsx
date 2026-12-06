import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';

export type DialogTone = 'primary' | 'danger' | 'warning' | 'error' | 'success' | 'info';

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  details?: string[];
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger' | 'warning';
}

export interface PromptDialogOptions {
  title: string;
  message?: string;
  label: string;
  placeholder?: string;
  defaultValue?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  validate?: (value: string) => string | null;
}

export interface AlertDialogOptions {
  title: string;
  message: string;
  details?: string[];
  tone?: 'error' | 'warning' | 'success' | 'info';
  confirmLabel?: string;
  actionLabel?: string;
  onAction?: () => void;
}

type ActiveDialogState =
  | {
      kind: 'confirm';
      options: ConfirmDialogOptions;
      resolve: (value: boolean) => void;
    }
  | {
      kind: 'prompt';
      options: PromptDialogOptions;
      resolve: (value: string | null) => void;
    }
  | {
      kind: 'alert';
      options: AlertDialogOptions;
      resolve: () => void;
    };

interface AppDialogContextValue {
  confirm: (options: ConfirmDialogOptions) => Promise<boolean>;
  prompt: (options: PromptDialogOptions) => Promise<string | null>;
  alertModal: (options: AlertDialogOptions) => Promise<void>;
}

const AppDialogContext = createContext<AppDialogContextValue | null>(null);

const APP_ALERT_EVENT = 'signalos:app-alert';

export function triggerAppAlert(options: AlertDialogOptions) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<AlertDialogOptions>(APP_ALERT_EVENT, { detail: options }));
  }
}

export function useAppDialog(): AppDialogContextValue {
  const ctx = useContext(AppDialogContext);
  if (!ctx) {
    throw new Error('useAppDialog must be used inside <AppDialogProvider>');
  }
  return ctx;
}

function ToneIcon({ tone }: { tone: DialogTone }) {
  switch (tone) {
    case 'danger':
    case 'error':
      return (
        <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
          <ShieldAlert className="w-5 h-5 text-rose-600" />
        </div>
      );
    case 'warning':
      return (
        <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5 text-amber-600" />
        </div>
      );
    case 'success':
      return (
        <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
        </div>
      );
    default:
      return (
        <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
          <Info className="w-5 h-5 text-blue-600" />
        </div>
      );
  }
}

export function AppDialogProvider({ children }: { children: React.ReactNode }) {
  const [queue, setQueue] = useState<ActiveDialogState[]>([]);
  const [promptValue, setPromptValue] = useState('');
  const [promptError, setPromptError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const active = queue[0] || null;

  useEffect(() => {
    if (active?.kind === 'prompt') {
      setPromptValue(active.options.defaultValue ?? '');
      setPromptError(null);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [active]);

  const enqueueDialog = useCallback((item: ActiveDialogState) => {
    setQueue((prev) => [...prev, item]);
  }, []);

  const shiftDialog = useCallback(() => {
    setQueue((prev) => prev.slice(1));
  }, []);

  const confirm = useCallback(
    (options: ConfirmDialogOptions) =>
      new Promise<boolean>((resolve) => {
        enqueueDialog({ kind: 'confirm', options, resolve });
      }),
    [enqueueDialog]
  );

  const prompt = useCallback(
    (options: PromptDialogOptions) =>
      new Promise<string | null>((resolve) => {
        enqueueDialog({ kind: 'prompt', options, resolve });
      }),
    [enqueueDialog]
  );

  const alertModal = useCallback(
    (options: AlertDialogOptions) =>
      new Promise<void>((resolve) => {
        enqueueDialog({ kind: 'alert', options, resolve });
      }),
    [enqueueDialog]
  );

  useEffect(() => {
    const onGlobalAlert = (e: Event) => {
      const detail = (e as CustomEvent<AlertDialogOptions>).detail;
      if (detail?.message) {
        void alertModal(detail);
      }
    };
    window.addEventListener(APP_ALERT_EVENT, onGlobalAlert);
    return () => window.removeEventListener(APP_ALERT_EVENT, onGlobalAlert);
  }, [alertModal]);

  const handleDismiss = useCallback(() => {
    if (!active) return;
    if (active.kind === 'confirm') active.resolve(false);
    else if (active.kind === 'prompt') active.resolve(null);
    else active.resolve();
    shiftDialog();
  }, [active, shiftDialog]);

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, handleDismiss]);

  const handleConfirmSubmit = () => {
    if (!active) return;
    if (active.kind === 'confirm') {
      active.resolve(true);
      shiftDialog();
      return;
    }
    if (active.kind === 'alert') {
      active.resolve();
      shiftDialog();
      return;
    }
    if (active.kind === 'prompt') {
      const trimmed = promptValue.trim();
      if (!trimmed) {
        setPromptError('Please enter a valid value before saving.');
        return;
      }
      if (active.options.validate) {
        const err = active.options.validate(trimmed);
        if (err) {
          setPromptError(err);
          return;
        }
      }
      active.resolve(trimmed);
      shiftDialog();
    }
  };

  const activeTone: DialogTone = active
    ? active.kind === 'prompt'
      ? 'primary'
      : active.options.tone || (active.kind === 'alert' ? 'info' : 'warning')
    : 'primary';

  const confirmButtonStyle =
    activeTone === 'danger' || activeTone === 'error'
      ? 'bg-rose-600 hover:bg-rose-700 text-white focus:ring-rose-500'
      : activeTone === 'warning'
      ? 'bg-amber-600 hover:bg-amber-700 text-white focus:ring-amber-500'
      : activeTone === 'success'
      ? 'bg-emerald-600 hover:bg-emerald-700 text-white focus:ring-emerald-500'
      : 'bg-blue-600 hover:bg-blue-700 text-white focus:ring-blue-500';

  return (
    <AppDialogContext.Provider value={{ confirm, prompt, alertModal }}>
      {children}

      {active && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="signalos-dialog-title"
          onClick={handleDismiss}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 pt-5 pb-4 flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/70">
              <div className="flex items-start gap-3">
                <ToneIcon tone={activeTone} />
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
                    SignalOS · System Notice
                  </span>
                  <h3 id="signalos-dialog-title" className="text-sm font-bold text-slate-900 mt-0.5">
                    {active.options.title}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDismiss}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition cursor-pointer"
                aria-label="Close popup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleConfirmSubmit();
              }}
              className="p-5 space-y-4"
            >
              {active.options.message && (
                <p className="text-xs leading-relaxed text-slate-600 whitespace-pre-line">
                  {active.options.message}
                </p>
              )}

              {(active.kind === 'confirm' || active.kind === 'alert') &&
                active.options.details &&
                active.options.details.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5 max-h-40 overflow-y-auto">
                    {active.options.details.map((line, i) => (
                      <div key={i} className="flex items-start gap-2 text-[11px] font-mono text-slate-700">
                        <AlertCircle className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span className="break-all">{line}</span>
                      </div>
                    ))}
                  </div>
                )}

              {active.kind === 'prompt' && (
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    {active.options.label}
                  </label>
                  <input
                    ref={inputRef}
                    type="text"
                    value={promptValue}
                    onChange={(e) => {
                      setPromptValue(e.target.value);
                      if (promptError) setPromptError(null);
                    }}
                    placeholder={active.options.placeholder}
                    className={`w-full px-3 py-2 text-xs font-mono rounded-lg border bg-white text-slate-900 focus:outline-none focus:ring-2 transition ${
                      promptError
                        ? 'border-rose-400 focus:ring-rose-200'
                        : 'border-slate-300 focus:border-blue-500 focus:ring-blue-100'
                    }`}
                  />
                  {promptError && (
                    <p className="text-[11px] text-rose-600 font-medium flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{promptError}</span>
                    </p>
                  )}
                </div>
              )}

              {/* Footer Actions */}
              <div className="pt-2 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100">
                {active.kind !== 'alert' && (
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer"
                  >
                    {active.options.cancelLabel || 'Cancel'}
                  </button>
                )}

                {active.kind === 'alert' && active.options.actionLabel && active.options.onAction && (
                  <button
                    type="button"
                    onClick={() => {
                      active.options.onAction?.();
                      handleConfirmSubmit();
                    }}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition cursor-pointer"
                  >
                    {active.options.actionLabel}
                  </button>
                )}

                <button
                  type="submit"
                  className={`px-4 py-2 rounded-lg text-xs font-semibold shadow-xs transition cursor-pointer focus:outline-none focus:ring-2 ${confirmButtonStyle}`}
                >
                  {active.options.confirmLabel ||
                    (active.kind === 'alert' ? 'Got It' : active.kind === 'prompt' ? 'Save Value' : 'Confirm')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppDialogContext.Provider>
  );
}
