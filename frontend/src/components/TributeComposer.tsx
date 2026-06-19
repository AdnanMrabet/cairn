'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Hammer, Loader2 } from 'lucide-react';

const MIN = 8;
const MAX = 400;

interface TributeComposerProps {
  canWrite: boolean;
  busy: boolean;
  onSubmit: (tribute: string) => void;
  needsWallet: boolean;
  onConnect: () => void;
}

export default function TributeComposer({
  canWrite,
  busy,
  onSubmit,
  needsWallet,
  onConnect,
}: TributeComposerProps) {
  const [text, setText] = useState('');
  const trimmed = text.trim();
  const valid = trimmed.length >= MIN && trimmed.length <= MAX;
  const tooShort = trimmed.length > 0 && trimmed.length < MIN;

  return (
    <div className="rounded-2xl border border-plaza-line bg-plaza-deep/70 p-6 sm:p-8">
      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-torch">Petition</p>
      <h2 className="mt-2 font-display text-2xl text-stone-pale sm:text-3xl">
        Name what deserves to stand
      </h2>
      <p className="mt-2 font-body text-sm leading-relaxed text-stone-mute">
        Describe a person, a place, a moment, or an idea worth commemorating. The Architect reads
        your tribute and designs a buildable monument; you then raise it into the plaza.
      </p>

      <div className="mt-5">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MAX + 40))}
          rows={4}
          placeholder="For the keepers of the old lighthouse, who held the dark back so the ships came home."
          className="w-full resize-none rounded-xl border border-plaza-line bg-plaza-void/60 p-4 font-body text-sm text-stone-pale outline-none transition placeholder:text-stone-dim focus:border-torch/50"
        />
        <div className="mt-2 flex items-center justify-between">
          <span
            className={
              'font-body text-xs ' + (tooShort ? 'text-rose-300' : 'text-stone-dim')
            }
          >
            {tooShort
              ? `At least ${MIN} characters to carve`
              : trimmed.length > MAX
                ? 'Tribute is too long'
                : 'A short, dignified line reads best'}
          </span>
          <span className="font-mono text-xs text-stone-dim">
            {trimmed.length}/{MAX}
          </span>
        </div>
      </div>

      {needsWallet ? (
        <button
          onClick={onConnect}
          className="mt-4 w-full rounded-full border border-torch/40 bg-torch/10 px-6 py-3 font-body text-sm font-semibold text-torch transition hover:bg-torch/15"
        >
          Connect a wallet to petition
        </button>
      ) : (
        <motion.button
          whileTap={{ scale: 0.985 }}
          disabled={!valid || !canWrite || busy}
          onClick={() => valid && onSubmit(trimmed)}
          className="group mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-torch px-6 py-3 font-body text-sm font-semibold text-plaza-void transition hover:bg-torch-bright disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? (
            <>
              <Loader2 size={15} strokeWidth={2} className="animate-spin" />
              Carving the petition...
            </>
          ) : (
            <>
              <Hammer size={15} strokeWidth={2} />
              Lay the petition
            </>
          )}
        </motion.button>
      )}
    </div>
  );
}
