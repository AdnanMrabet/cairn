'use client';

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, TriangleAlert, Info, ExternalLink, X } from 'lucide-react';

export type ToastKind = 'good' | 'warn' | 'info';

export interface Toast {
  id: number;
  kind: ToastKind;
  title: string;
  body?: string;
  href?: string;
  hrefLabel?: string;
}

interface ToastInput {
  kind: ToastKind;
  title: string;
  body?: string;
  href?: string;
  hrefLabel?: string;
}

interface ToastApi {
  push: (t: ToastInput) => void;
}

const ToastCtx = createContext<ToastApi | null>(null);

export function useToasts(): ToastApi {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error('useToasts must be used inside ToastProvider');
  return ctx;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (t: ToastInput) => {
      const id = seq.current++;
      setToasts((list) => [...list, { ...t, id }]);
      if (t.kind !== 'warn') {
        setTimeout(() => dismiss(id), 8000);
      }
    },
    [dismiss],
  );

  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(92vw,22rem)] flex-col gap-2">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.97 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto overflow-hidden rounded-xl border border-plaza-line bg-plaza-deep/95 p-3 shadow-2xl backdrop-blur"
            >
              <div className="flex items-start gap-3">
                <span
                  className={
                    'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ' +
                    (t.kind === 'good'
                      ? 'border-torch/40 text-torch'
                      : t.kind === 'warn'
                        ? 'border-rose-400/40 text-rose-300'
                        : 'border-stone-mute/40 text-stone-moon')
                  }
                >
                  {t.kind === 'good' ? (
                    <Check size={15} strokeWidth={1.75} />
                  ) : t.kind === 'warn' ? (
                    <TriangleAlert size={15} strokeWidth={1.75} />
                  ) : (
                    <Info size={15} strokeWidth={1.75} />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-body text-sm font-semibold text-stone-pale">{t.title}</p>
                  {t.body ? (
                    <p className="mt-0.5 font-body text-[13px] leading-snug text-stone-mute">
                      {t.body}
                    </p>
                  ) : null}
                  {t.href ? (
                    <a
                      href={t.href}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-torch hover:text-torch-bright"
                    >
                      {t.hrefLabel ?? 'open'}
                      <ExternalLink size={11} strokeWidth={2} />
                    </a>
                  ) : null}
                </div>
                <button
                  aria-label="Dismiss notice"
                  onClick={() => dismiss(t.id)}
                  className="text-stone-dim transition hover:text-stone-moon"
                >
                  <X size={15} strokeWidth={1.75} />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}
