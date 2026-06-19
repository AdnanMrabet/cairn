'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Hammer, Loader2, Ruler, Orbit } from 'lucide-react';
import PlinthThumb from './PlinthThumb';
import type { Monument } from '@/lib/contract';
import { CROWN_LABEL, FORM_LABEL, shortAddr, titleCase } from '@/lib/format';

interface MonumentCardProps {
  monument: Monument;
  canWrite: boolean;
  raising: boolean;
  pending: boolean;
  justConfirmed: boolean;
  onRaise: (m: Monument) => void;
  onSelect: (m: Monument) => void;
  needsWallet: boolean;
  onConnect: () => void;
}

export default function MonumentCard({
  monument,
  canWrite,
  raising,
  pending,
  justConfirmed,
  onRaise,
  onSelect,
  needsWallet,
  onConnect,
}: MonumentCardProps) {
  const [orbit, setOrbit] = useState(false);
  const raised = monument.status === 'RAISED';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={
        'group flex flex-col overflow-hidden rounded-2xl border bg-plaza-deep/60 transition ' +
        (justConfirmed
          ? 'animate-border-seal'
          : pending
            ? 'border-dashed border-torch/40 opacity-80'
            : 'border-plaza-line hover:border-stone-dim')
      }
    >
      <div
        className="relative aspect-square w-full cursor-pointer"
        onMouseEnter={() => setOrbit(true)}
        onMouseLeave={() => setOrbit(false)}
        onClick={() => onSelect(monument)}
      >
        {raised ? (
          <PlinthThumb monument={monument} orbit={orbit} />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-plaza-void/50">
            <div className="text-center">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-stone-dim">
                awaiting the architect
              </span>
            </div>
          </div>
        )}
        {raised && (
          <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-plaza-void/70 px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-stone-mute backdrop-blur">
            <Orbit size={10} strokeWidth={2} /> orbit
          </span>
        )}
        {pending && (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-torch/15 px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-torch">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-torch" /> raising
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="line-clamp-2 font-body text-sm leading-snug text-stone-pale">
          {monument.tribute}
        </p>

        {raised ? (
          <>
            {monument.inscription && (
              <p className="mt-2 font-display text-sm italic text-torch/90">
                &ldquo;{monument.inscription}&rdquo;
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Chip>{FORM_LABEL[monument.form as keyof typeof FORM_LABEL] ?? 'Form'}</Chip>
              <Chip>{titleCase(monument.material || 'stone')}</Chip>
              <Chip>{monument.tiers} tiers</Chip>
              <Chip>{CROWN_LABEL[monument.crown as keyof typeof CROWN_LABEL] ?? 'Bare'}</Chip>
            </div>
            <div className="mt-3 flex items-center gap-2 border-t border-plaza-line pt-3">
              <Ruler size={14} strokeWidth={1.75} className="text-torch" />
              <span className="font-mono text-lg text-stone-pale">{monument.height_m}</span>
              <span className="font-body text-xs text-stone-mute">meters tall</span>
            </div>
          </>
        ) : (
          <div className="mt-auto pt-3">
            {needsWallet ? (
              <button
                onClick={onConnect}
                className="w-full rounded-full border border-torch/40 bg-torch/10 px-4 py-2 font-body text-xs font-semibold text-torch transition hover:bg-torch/15"
              >
                Connect to raise
              </button>
            ) : (
              <button
                disabled={!canWrite || raising || pending}
                onClick={() => onRaise(monument)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-torch px-4 py-2 font-body text-xs font-semibold text-plaza-void transition hover:bg-torch-bright disabled:cursor-not-allowed disabled:opacity-50"
              >
                {raising ? (
                  <>
                    <Loader2 size={13} strokeWidth={2} className="animate-spin" /> Raising
                  </>
                ) : (
                  <>
                    <Hammer size={13} strokeWidth={2} /> Raise this monument
                  </>
                )}
              </button>
            )}
          </div>
        )}

        <p className="mt-3 font-mono text-[10px] text-stone-dim">
          {monument.id} by {shortAddr(monument.author)}
        </p>
      </div>
    </motion.div>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-plaza-line bg-plaza-slab/50 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-stone-moon">
      {children}
    </span>
  );
}
