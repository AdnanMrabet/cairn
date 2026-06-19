'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, ChevronUp, LogOut, ExternalLink, CircleAlert } from 'lucide-react';
import { useWallet } from '@/hooks/useWallet';
import { CONTRACT_ADDRESS, EXPLORER, FAUCET } from '@/lib/contract';
import { shortAddr } from '@/lib/format';
import CopyChip from './CopyChip';

export default function PlinthBar() {
  const wallet = useWallet();
  const [open, setOpen] = useState(false);

  const connected = !!wallet.address;
  const dotClass = connected && wallet.onBradbury ? 'bg-torch' : 'bg-stone-dim';

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-plaza-line bg-plaza-void/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* left: live network + contract */}
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${dotClass} ${connected ? 'animate-torch-flicker' : ''}`} />
            <span className="hidden font-mono text-[11px] uppercase tracking-[0.18em] text-stone-mute sm:inline">
              Bradbury
            </span>
          </span>
          <span className="hidden h-4 w-px bg-plaza-line sm:block" />
          <CopyChip
            value={CONTRACT_ADDRESS}
            label={shortAddr(CONTRACT_ADDRESS)}
            className="hidden sm:inline-flex"
          />
        </div>

        {/* right: wallet control */}
        <div className="relative">
          {!connected ? (
            <button
              onClick={wallet.connect}
              disabled={wallet.connecting}
              className="inline-flex items-center gap-2 rounded-full bg-torch px-4 py-2 font-body text-sm font-semibold text-plaza-void transition hover:bg-torch-bright disabled:opacity-60"
            >
              <Wallet size={15} strokeWidth={2} />
              {wallet.connecting ? 'Opening wallet...' : wallet.hasProvider ? 'Connect wallet' : 'Get a wallet'}
            </button>
          ) : (
            <button
              onClick={() => setOpen((v) => !v)}
              className="inline-flex items-center gap-2 rounded-full border border-plaza-line bg-plaza-deep px-4 py-2 font-mono text-xs text-stone-pale transition hover:border-stone-dim"
            >
              <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
              {shortAddr(wallet.address!)}
              <ChevronUp
                size={14}
                strokeWidth={2}
                className={`transition ${open ? 'rotate-0' : 'rotate-180'}`}
              />
            </button>
          )}

          <AnimatePresence>
            {open && connected && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="absolute bottom-full right-0 mb-3 w-72 rounded-2xl border border-plaza-line bg-plaza-deep p-4 shadow-2xl"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-stone-dim">
                  Connected address
                </p>
                <CopyChip
                  value={wallet.address!}
                  label={wallet.address!}
                  className="mt-1 w-full"
                />
                {wallet.balance !== null && (
                  <p className="mt-3 font-body text-sm text-stone-moon">
                    Balance <span className="font-mono text-stone-pale">{wallet.balance} GEN</span>
                  </p>
                )}
                {!wallet.onBradbury && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-400/25 bg-rose-500/5 p-2.5">
                    <CircleAlert size={14} strokeWidth={2} className="mt-0.5 shrink-0 text-rose-300" />
                    <p className="font-body text-xs text-rose-200">
                      Wrong network. Reconnect to switch to Bradbury Testnet.
                    </p>
                  </div>
                )}
                <div className="mt-4 flex flex-col gap-2">
                  <a
                    href={FAUCET}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-between rounded-lg border border-torch/30 bg-torch/5 px-3 py-2 font-body text-xs text-torch transition hover:bg-torch/10"
                  >
                    Claim test GEN at the faucet
                    <ExternalLink size={12} strokeWidth={2} />
                  </a>
                  <a
                    href={`${EXPLORER}/address/${wallet.address}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-between rounded-lg px-3 py-2 font-body text-xs text-stone-mute transition hover:text-stone-pale"
                  >
                    View on explorer
                    <ExternalLink size={12} strokeWidth={1.75} />
                  </a>
                  <button
                    onClick={() => {
                      wallet.disconnect();
                      setOpen(false);
                    }}
                    className="inline-flex items-center justify-between rounded-lg px-3 py-2 font-body text-xs text-stone-mute transition hover:text-rose-300"
                  >
                    Disconnect
                    <LogOut size={12} strokeWidth={1.75} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      {wallet.error && (
        <p className="px-4 pb-2 text-center font-body text-xs text-rose-300 sm:px-6">{wallet.error}</p>
      )}
    </div>
  );
}
