'use client';

import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { copyText } from '@/lib/format';

export default function CopyChip({
  value,
  label,
  className = '',
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    const ok = await copyText(value);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <button
      onClick={onCopy}
      aria-label={`Copy ${label ?? 'value'}`}
      className={
        'group inline-flex items-center gap-1.5 font-mono text-xs text-stone-mute transition hover:text-stone-pale ' +
        className
      }
    >
      <span className="truncate">{label ?? value}</span>
      {copied ? (
        <Check size={13} strokeWidth={2} className="text-torch" />
      ) : (
        <Copy size={13} strokeWidth={1.75} className="opacity-60 group-hover:opacity-100" />
      )}
    </button>
  );
}
