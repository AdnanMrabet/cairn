'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { BRADBURY_PARAMS, type Hex } from '@/lib/contract';

interface EthereumProvider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
}

function getProvider(): EthereumProvider | null {
  if (typeof window === 'undefined') return null;
  const eth = (window as unknown as { ethereum?: EthereumProvider }).ethereum;
  return eth ?? null;
}

export interface WalletState {
  address: Hex | null;
  chainId: string | null;
  balance: string | null;
  connecting: boolean;
  hasProvider: boolean;
  onBradbury: boolean;
  error: string | null;
}

function weiToGen(hex: string, maxFrac = 4): string {
  try {
    const n = BigInt(hex);
    const whole = n / 10n ** 18n;
    const frac = (n % 10n ** 18n)
      .toString()
      .padStart(18, '0')
      .slice(0, maxFrac)
      .replace(/0+$/, '');
    return frac ? `${whole}.${frac}` : whole.toString();
  } catch {
    return '0';
  }
}

type WalletHook = WalletState & {
  connect: () => Promise<void>;
  disconnect: () => void;
  refreshChain: () => Promise<void>;
  refreshBalance: () => Promise<void>;
  provider: EthereumProvider | null;
};

function useWalletState(): WalletHook {
  const [state, setState] = useState<WalletState>({
    address: null,
    chainId: null,
    balance: null,
    connecting: false,
    hasProvider: false,
    onBradbury: false,
    error: null,
  });

  useEffect(() => {
    setState((s) => ({ ...s, hasProvider: !!getProvider() }));
  }, []);

  const refreshChain = useCallback(async () => {
    const p = getProvider();
    if (!p) return;
    try {
      const cid = (await p.request({ method: 'eth_chainId' })) as string;
      setState((s) => ({
        ...s,
        chainId: cid,
        onBradbury: cid?.toLowerCase() === BRADBURY_PARAMS.chainId.toLowerCase(),
      }));
    } catch {
      /* ignore */
    }
  }, []);

  const refreshBalance = useCallback(async () => {
    const p = getProvider();
    if (!p) return;
    setState((cur) => {
      if (!cur.address) return cur;
      p.request({ method: 'eth_getBalance', params: [cur.address, 'latest'] })
        .then((bal) => setState((s) => ({ ...s, balance: weiToGen(String(bal)) })))
        .catch(() => undefined);
      return cur;
    });
  }, []);

  const connect = useCallback(async () => {
    const p = getProvider();
    if (!p) {
      setState((s) => ({ ...s, error: 'No wallet detected. Install MetaMask to raise a monument.' }));
      return;
    }
    setState((s) => ({ ...s, connecting: true, error: null }));
    try {
      const accounts = (await p.request({ method: 'eth_requestAccounts' })) as string[];
      try {
        await p.request({ method: 'wallet_addEthereumChain', params: [BRADBURY_PARAMS] });
      } catch {
        /* already added */
      }
      try {
        await p.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: BRADBURY_PARAMS.chainId }],
        });
      } catch {
        /* user may decline switch */
      }
      const cid = (await p.request({ method: 'eth_chainId' })) as string;
      setState({
        address: (accounts[0] as Hex) ?? null,
        chainId: cid,
        balance: null,
        connecting: false,
        hasProvider: true,
        onBradbury: cid?.toLowerCase() === BRADBURY_PARAMS.chainId.toLowerCase(),
        error: null,
      });
    } catch (e) {
      const msg = /reject|denied/i.test(String(e))
        ? 'You declined the connection request.'
        : 'Could not connect the wallet. Try again.';
      setState((s) => ({ ...s, connecting: false, error: msg }));
    }
  }, []);

  const disconnect = useCallback(() => {
    setState((s) => ({ ...s, address: null, balance: null }));
  }, []);

  useEffect(() => {
    const p = getProvider();
    if (!p || !p.on) return;
    const onAccounts = (...args: unknown[]) => {
      const accts = args[0] as string[];
      setState((s) => ({ ...s, address: (accts?.[0] as Hex) ?? null }));
    };
    const onChain = (...args: unknown[]) => {
      const cid = args[0] as string;
      setState((s) => ({
        ...s,
        chainId: cid,
        onBradbury: cid?.toLowerCase() === BRADBURY_PARAMS.chainId.toLowerCase(),
      }));
    };
    p.on('accountsChanged', onAccounts);
    p.on('chainChanged', onChain);
    return () => {
      p.removeListener?.('accountsChanged', onAccounts);
      p.removeListener?.('chainChanged', onChain);
    };
  }, []);

  useEffect(() => {
    if (state.address) refreshBalance();
  }, [state.address, refreshBalance]);

  return { ...state, connect, disconnect, refreshChain, refreshBalance, provider: getProvider() };
}

const WalletCtx = createContext<WalletHook | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const wallet = useWalletState();
  return <WalletCtx.Provider value={wallet}>{children}</WalletCtx.Provider>;
}

export function useWallet(): WalletHook {
  const ctx = useContext(WalletCtx);
  if (!ctx) throw new Error('useWallet must be used within a WalletProvider');
  return ctx;
}
