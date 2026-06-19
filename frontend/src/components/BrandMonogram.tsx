'use client';

export default function BrandMonogram() {
  return (
    <div className="flex items-center gap-3 select-none">
      <span className="flex h-9 w-9 items-center justify-center rounded-md border border-plaza-line bg-plaza-deep/70 backdrop-blur">
        <svg viewBox="0 0 28 28" className="h-5 w-5" fill="none" aria-hidden="true">
          <path d="M14 3 L23 25 H5 Z" stroke="#b8c4d0" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="14" cy="3" r="2" fill="#e0a86a" />
          <path d="M9 25 H19" stroke="#e0a86a" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </span>
      <div className="leading-none">
        <p className="font-display text-lg tracking-wide text-stone-pale">cairn</p>
        <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.28em] text-stone-dim">
          monument architect
        </p>
      </div>
    </div>
  );
}
