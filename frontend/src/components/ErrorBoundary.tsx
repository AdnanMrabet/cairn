'use client';

import { Component, type ReactNode } from 'react';
import { RotateCcw, ExternalLink } from 'lucide-react';
import { EXPLORER, CONTRACT_ADDRESS } from '@/lib/contract';

interface Props {
  children: ReactNode;
}
interface State {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(err: unknown): State {
    return { hasError: true, message: String((err as { message?: string })?.message ?? err) };
  }

  render() {
    if (this.state.hasError) {
      const notFound = /not found|reverted/i.test(this.state.message);
      return (
        <div className="mx-auto my-10 max-w-xl rounded-2xl border border-rose-400/25 bg-plaza-deep p-8 text-center">
          <p className="font-display text-2xl text-stone-pale">The plaza could not be read</p>
          <p className="mt-3 font-body text-sm text-stone-mute">
            {notFound
              ? 'No monument registry answered at the configured address on Bradbury. The deployment may need to be repaired.'
              : 'A break occurred while reaching the chain. The standing monuments are safe on-chain; this is a display fault.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="inline-flex items-center gap-2 rounded-full bg-torch px-5 py-2.5 font-body text-sm font-semibold text-plaza-void transition hover:bg-torch-bright"
            >
              <RotateCcw size={14} strokeWidth={2} />
              Try again
            </button>
            <a
              href={`${EXPLORER}/address/${CONTRACT_ADDRESS}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-plaza-line px-5 py-2.5 font-body text-sm text-stone-moon transition hover:text-stone-pale"
            >
              Inspect on explorer
              <ExternalLink size={13} strokeWidth={1.75} />
            </a>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
