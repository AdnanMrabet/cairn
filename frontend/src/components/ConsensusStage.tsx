'use client';

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink } from 'lucide-react';
import PlazaCanvas from './PlazaCanvas';
import { statusName, type LeaderDraft, type Monument } from '@/lib/contract';
import { EXPLORER } from '@/lib/contract';

interface ConsensusStageProps {
  open: boolean;
  status: string;
  draft: LeaderDraft | null;
  elapsed: number;
  hash: string | null;
  base: Monument | null;
}

const PHASES = ['PROPOSING', 'COMMITTING', 'REVEALING', 'ACCEPTED'];

function phaseLine(status: string): string {
  const s = statusName(status);
  if (s === 'PENDING' || s === 'PROPOSING') return 'The Architect drafts the form in stone.';
  if (s === 'COMMITTING') return 'Validators commit their independent designs.';
  if (s === 'REVEALING') return 'Designs are revealed and the height is reconciled.';
  if (s === 'LEADER_TIMEOUT') return 'Leader rotating. The plaza waits, the work continues.';
  if (s === 'VALIDATORS_TIMEOUT') return 'Validators regrouping. Still raising, no fault.';
  if (s === 'ACCEPTED' || s === 'FINALIZED') return 'Consensus sealed. The monument stands.';
  if (s === 'UNDETERMINED') return 'No quorum this round. The ground is cleared to try again.';
  return 'Working through consensus on Bradbury.';
}

export default function ConsensusStage({
  open,
  status,
  draft,
  elapsed,
  hash,
  base,
}: ConsensusStageProps) {
  const [assemble, setAssemble] = useState(0.18);

  // Build a preview monument from the leader draft (or the base record).
  const preview = useMemo<Monument | null>(() => {
    if (!base) return null;
    return {
      ...base,
      form: (draft?.form as Monument['form']) || base.form || 'OBELISK',
      material: (draft?.material as Monument['material']) || base.material || 'GRANITE',
      crown: (draft?.crown as Monument['crown']) || base.crown || 'NONE',
      tiers: draft?.tiers || base.tiers || 4,
      height_m: draft?.height_m || base.height_m || 24,
      inscription: draft?.inscription || base.inscription || '',
    };
  }, [base, draft]);

  // Slowly assemble tier by tier as time passes; jump to full at acceptance.
  useEffect(() => {
    const s = statusName(status);
    if (s === 'ACCEPTED' || s === 'FINALIZED') {
      setAssemble(1);
      return;
    }
    const target = draft ? 0.85 : 0.55;
    const id = setInterval(() => {
      setAssemble((a) => Math.min(target, a + 0.04));
    }, 900);
    return () => clearInterval(id);
  }, [status, draft]);

  const sName = statusName(status);
  const activePhase = PHASES.indexOf(sName === 'FINALIZED' ? 'ACCEPTED' : sName);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex flex-col bg-plaza-void/96 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="mx-auto flex h-full w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-10">
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-torch">
              Raising the monument
            </p>
            <h2 className="mt-3 text-center font-display text-3xl text-stone-pale sm:text-4xl">
              {phaseLine(status)}
            </h2>

            <div className="relative mt-6 h-[42vh] max-h-[420px] w-full overflow-hidden rounded-2xl border border-plaza-line">
              {preview && (
                <PlazaCanvas
                  monument={preview}
                  assemble={assemble}
                  interactive={false}
                  paused={false}
                />
              )}
            </div>

            {/* phase rail */}
            <div className="mt-6 flex w-full max-w-xl items-center justify-between gap-2">
              {PHASES.map((p, i) => {
                const reached = activePhase >= i || sName === 'ACCEPTED' || sName === 'FINALIZED';
                return (
                  <div key={p} className="flex flex-1 items-center gap-2">
                    <span
                      className={
                        'h-2 w-2 shrink-0 rounded-full transition ' +
                        (reached ? 'bg-torch' : 'bg-plaza-line')
                      }
                    />
                    <span
                      className={
                        'font-mono text-[9px] uppercase tracking-wider transition ' +
                        (reached ? 'text-stone-moon' : 'text-stone-dim')
                      }
                    >
                      {p.toLowerCase()}
                    </span>
                    {i < PHASES.length - 1 && (
                      <span
                        className={
                          'h-px flex-1 transition ' + (reached ? 'bg-torch/40' : 'bg-plaza-line')
                        }
                      />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
              <span className="font-mono text-xs text-stone-dim">
                status <span className="text-stone-moon">{sName.toLowerCase()}</span>
              </span>
              <span className="font-mono text-xs text-stone-dim">
                elapsed <span className="text-stone-moon">{elapsed}s</span>
              </span>
              {hash && (
                <a
                  href={`${EXPLORER}/tx/${hash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-xs text-torch hover:text-torch-bright"
                >
                  view transaction
                  <ExternalLink size={11} strokeWidth={2} />
                </a>
              )}
            </div>

            {draft && (
              <p className="mt-4 max-w-md text-center font-body text-xs text-stone-mute">
                Leader draft, sealing under consensus: a {String(draft.form ?? '').toLowerCase()} of
                {' '}
                {draft.height_m ?? '...'} meters. The final dimension is reconciled across validators.
              </p>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
