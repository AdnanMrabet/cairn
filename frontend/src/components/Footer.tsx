'use client';

import { ExternalLink } from 'lucide-react';
import { CONTRACT_ADDRESS, DEPLOY_TX, EXPLORER, FAUCET } from '@/lib/contract';
import { shortAddr } from '@/lib/format';

// A single carved-baseline footer: one centered ribbon, no columns.
export default function Footer() {
  return (
    <footer className="border-t border-plaza-line bg-plaza-void px-4 pb-28 pt-12 text-center sm:px-6">
      <p className="font-display text-2xl text-stone-pale">cairn</p>
      <p className="mx-auto mt-3 max-w-md font-body text-sm leading-relaxed text-stone-mute">
        An on-chain Architect that turns a tribute into a buildable monument and raises it in a
        plaza that never forgets. Built on GenLayer; the height in meters is settled across
        validators.
      </p>
      <div className="mx-auto mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-mono text-xs text-stone-dim">
        <a
          href={`${EXPLORER}/address/${CONTRACT_ADDRESS}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 transition hover:text-stone-moon"
        >
          contract {shortAddr(CONTRACT_ADDRESS)}
          <ExternalLink size={11} strokeWidth={2} />
        </a>
        <span className="text-plaza-line">/</span>
        <a
          href={`${EXPLORER}/tx/${DEPLOY_TX}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 transition hover:text-stone-moon"
        >
          deploy tx
          <ExternalLink size={11} strokeWidth={2} />
        </a>
        <span className="text-plaza-line">/</span>
        <a
          href={FAUCET}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-torch transition hover:text-torch-bright"
        >
          faucet
          <ExternalLink size={11} strokeWidth={2} />
        </a>
      </div>
      <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.24em] text-stone-dim">
        Bradbury Testnet, real chain data only
      </p>
    </footer>
  );
}
