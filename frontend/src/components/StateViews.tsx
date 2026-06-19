'use client';

import { RotateCcw, ExternalLink } from 'lucide-react';

export function PlinthSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-plaza-line bg-plaza-deep/60 p-4">
      <div className="aspect-square w-full rounded-xl bg-plaza-slab/60" />
      <div className="mt-4 h-3 w-2/3 rounded bg-plaza-slab/60" />
      <div className="mt-2 h-3 w-1/3 rounded bg-plaza-slab/50" />
    </div>
  );
}

export function EmptyPlaza({ onScrollToCompose }: { onScrollToCompose: () => void }) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-dashed border-plaza-line bg-plaza-deep/40 px-8 py-14 text-center">
      <svg
        viewBox="0 0 120 120"
        className="mx-auto h-24 w-24 text-stone-dim"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <path d="M60 18 L74 96 H46 Z" strokeLinejoin="round" />
        <path d="M40 96 H80" strokeLinecap="round" />
        <circle cx="60" cy="14" r="3.5" className="text-torch" stroke="#e0a86a" />
      </svg>
      <p className="mt-6 font-display text-2xl text-stone-pale">
        The plaza stands empty under the moon
      </p>
      <p className="mt-3 font-body text-sm leading-relaxed text-stone-mute">
        No tribute has yet been carved into stone here. Name who or what you wish to honour, and let
        the Architect raise the first monument on this ground.
      </p>
      <button
        onClick={onScrollToCompose}
        className="mt-6 rounded-full bg-torch px-6 py-2.5 font-body text-sm font-semibold text-plaza-void transition hover:bg-torch-bright"
      >
        Lay the first stone
      </button>
    </div>
  );
}

export function PlazaError({ onRetry, explorerHref }: { onRetry: () => void; explorerHref: string }) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-rose-400/25 bg-plaza-deep/60 px-8 py-12 text-center">
      <p className="font-display text-2xl text-stone-pale">Could not reach the registry</p>
      <p className="mt-3 font-body text-sm text-stone-mute">
        The standing monuments are kept on-chain. Bradbury did not answer the read just now, often a
        passing rate limit. Try again in a moment.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-full bg-torch px-5 py-2.5 font-body text-sm font-semibold text-plaza-void transition hover:bg-torch-bright"
        >
          <RotateCcw size={14} strokeWidth={2} />
          Retry the read
        </button>
        <a
          href={explorerHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-plaza-line px-5 py-2.5 font-body text-sm text-stone-moon transition hover:text-stone-pale"
        >
          Open explorer
          <ExternalLink size={13} strokeWidth={1.75} />
        </a>
      </div>
    </div>
  );
}
