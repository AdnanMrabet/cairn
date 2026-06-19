'use client';

import { useCallback, useRef, useState } from 'react';
import {
  makeWalletClient,
  pollUntilDecided,
  type Hex,
  type LeaderDraft,
  type WalletClient,
} from '@/lib/contract';

export type TxPhase = 'idle' | 'wallet' | 'submitted' | 'consensus' | 'confirmed' | 'error';

export interface TxState {
  phase: TxPhase;
  liveStatus: string;
  draft: LeaderDraft | null;
  hash: Hex | null;
  elapsed: number;
  error: string | null;
}

const INITIAL: TxState = {
  phase: 'idle',
  liveStatus: 'PENDING',
  draft: null,
  hash: null,
  elapsed: 0,
  error: null,
};

export interface RunArgs {
  address: Hex;
  submit: (client: WalletClient) => Promise<Hex>;
  onConfirmed?: (status: string, draft: LeaderDraft | null) => Promise<void> | void;
  onError?: (message: string) => void;
  mapError: (e: unknown) => string;
}

export function useTransaction() {
  const [state, setState] = useState<TxState>(INITIAL);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTimer = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };

  const reset = useCallback(() => {
    stopTimer();
    setState(INITIAL);
  }, []);

  const run = useCallback(async ({ address, submit, onConfirmed, onError, mapError }: RunArgs) => {
    stopTimer();
    setState({ ...INITIAL, phase: 'wallet' });
    const t0 = Date.now();
    timer.current = setInterval(() => {
      setState((s) => ({ ...s, elapsed: Math.floor((Date.now() - t0) / 1000) }));
    }, 1000);

    try {
      const client = makeWalletClient(address);
      const hash = await submit(client);
      setState((s) => ({ ...s, phase: 'submitted', hash }));

      const { status, draft } = await pollUntilDecided(client, hash, (liveStatus, d) => {
        setState((s) => ({
          ...s,
          phase: 'consensus',
          liveStatus,
          draft: d ?? s.draft,
        }));
      });

      if (status === 'ACCEPTED' || status === 'FINALIZED') {
        setState((s) => ({ ...s, phase: 'confirmed', liveStatus: status }));
        await onConfirmed?.(status, draft);
      } else if (status === 'UNDETERMINED') {
        const msg = 'Validators could not converge this round. You can raise it again.';
        setState((s) => ({ ...s, phase: 'error', liveStatus: status, error: msg }));
        onError?.(msg);
      } else {
        const msg = 'Bradbury is congested. The monument is still being worked through consensus.';
        setState((s) => ({ ...s, phase: 'error', liveStatus: status, error: msg }));
        onError?.(msg);
      }
    } catch (e) {
      const msg = mapError(e);
      setState((s) => ({ ...s, phase: 'error', error: msg }));
      onError?.(msg);
    } finally {
      stopTimer();
    }
  }, []);

  return { state, run, reset };
}
