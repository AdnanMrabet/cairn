'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[55] flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onCancel}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-plaza-line bg-plaza-deep p-6 shadow-2xl"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-display text-2xl text-stone-pale">{title}</h3>
              <button
                onClick={onCancel}
                aria-label="Close"
                className="text-stone-dim transition hover:text-stone-moon"
              >
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>
            <p className="mt-3 font-body text-sm leading-relaxed text-stone-mute">{body}</p>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                onClick={onCancel}
                className="rounded-full border border-plaza-line px-5 py-2.5 font-body text-sm text-stone-moon transition hover:border-stone-dim hover:text-stone-pale"
              >
                Step back
              </button>
              <button
                onClick={onConfirm}
                className="group inline-flex items-center justify-center gap-2 rounded-full bg-torch px-5 py-2.5 font-body text-sm font-semibold text-plaza-void transition hover:bg-torch-bright"
              >
                {confirmLabel}
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-plaza-void/15 transition group-hover:translate-x-0.5">
                  <ChevronRight size={13} strokeWidth={2.25} />
                </span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
