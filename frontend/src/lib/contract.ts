import { createClient } from 'genlayer-js';
import { testnetBradbury } from 'genlayer-js/chains';

// ----------------------------------------------------------------------------
// Deployed coordinates. CONTRACT_ADDRESS is replaced after the live deploy.
// IS_DEPLOYED is derived against a string-typed ZERO so the build never narrows
// the comparison to a constant false.
// ----------------------------------------------------------------------------
export const CONTRACT_ADDRESS = '0x55F91108B326Ce5288E7081f928c2433b87D23AD';
export const DEPLOY_TX: string = '0xbc45b2a7c32b0733c5666a966caab4384429e2749ffb9473c91e5948a06ba104';

const ZERO: string = '0x0000000000000000000000000000000000000000';
export const IS_DEPLOYED: boolean = CONTRACT_ADDRESS !== ZERO;

export const EXPLORER = 'https://explorer-bradbury.genlayer.com';
export const FAUCET = 'https://testnet-faucet.genlayer.foundation/';

// Contract method names (must match contracts/contract.py exactly).
export const FN_PETITION = 'petition';
export const FN_RAISE = 'raise_monument';
export const FN_GET_MONUMENTS = 'get_monuments';
export const FN_GET_MONUMENT = 'get_monument';
export const FN_GET_PALETTE = 'get_palette';
export const FN_GET_STATS = 'get_stats';

export const BRADBURY_PARAMS = {
  chainId: '0x107D', // 4221
  chainName: 'GenLayer Bradbury Testnet',
  nativeCurrency: { name: 'GEN', symbol: 'GEN', decimals: 18 },
  rpcUrls: ['https://rpc-bradbury.genlayer.com'],
  blockExplorerUrls: ['https://explorer-bradbury.genlayer.com/'],
};

export type Hex = `0x${string}`;

// ----------------------------------------------------------------------------
// Domain types
// ----------------------------------------------------------------------------
export type MonumentForm =
  | 'OBELISK'
  | 'CAIRN'
  | 'ARCH'
  | 'COLUMN'
  | 'STELE'
  | 'ZIGGURAT';

export type MonumentMaterial =
  | 'GRANITE'
  | 'BASALT'
  | 'MARBLE'
  | 'SANDSTONE'
  | 'BRONZE'
  | 'OBSIDIAN';

export type MonumentCrown =
  | 'NONE'
  | 'FLAME'
  | 'ORB'
  | 'STAR'
  | 'BEACON'
  | 'LAUREL';

export interface Monument {
  id: string;
  tribute: string;
  author: string;
  status: 'PETITIONED' | 'RAISED';
  created: string;
  form: MonumentForm | '';
  tiers: number;
  material: MonumentMaterial | '';
  crown: MonumentCrown | '';
  inscription: string;
  height_m: number;
}

export interface Stats {
  monuments: number;
  raised: number;
}

// ----------------------------------------------------------------------------
// Clients
// ----------------------------------------------------------------------------
export const readClient = createClient({ chain: testnetBradbury });

// genlayer-js signs through the injected browser wallet when given an address.
export const makeWalletClient = (account: Hex) =>
  createClient({ chain: testnetBradbury, account });

export type WalletClient = ReturnType<typeof makeWalletClient>;

// ----------------------------------------------------------------------------
// Retry: matches rate limit / network / "not found" indexing lag.
// ----------------------------------------------------------------------------
export async function withRpcRetry<T>(fn: () => Promise<T>, tries = 4): Promise<T> {
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      if (!/rate limit|429|timeout|network|fetch|not found/i.test(String(e))) throw e;
      await new Promise((r) => setTimeout(r, 2500 * 2 ** i));
    }
  }
  throw last;
}

// ----------------------------------------------------------------------------
// Reads
// ----------------------------------------------------------------------------
function normalizeMonument(raw: unknown): Monument {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    id: String(r.id ?? ''),
    tribute: String(r.tribute ?? ''),
    author: String(r.author ?? ''),
    status: (String(r.status ?? 'PETITIONED') as Monument['status']),
    created: String(r.created ?? '0'),
    form: (String(r.form ?? '') as Monument['form']),
    tiers: Number(r.tiers ?? 0),
    material: (String(r.material ?? '') as Monument['material']),
    crown: (String(r.crown ?? '') as Monument['crown']),
    inscription: String(r.inscription ?? ''),
    height_m: Number(r.height_m ?? 0),
  };
}

export async function fetchMonumentPage(start = 0): Promise<Monument[]> {
  const res = await withRpcRetry(() =>
    readClient.readContract({
      address: CONTRACT_ADDRESS as Hex,
      functionName: FN_GET_MONUMENTS,
      args: [start],
    }),
  );
  const arr = Array.isArray(res) ? res : [];
  return arr.map(normalizeMonument);
}

export async function fetchAllMonuments(): Promise<Monument[]> {
  const all: Monument[] = [];
  let start = 0;
  // Paged reads: 20 per page, newest first.
  for (let guard = 0; guard < 50; guard++) {
    const page = await fetchMonumentPage(start);
    all.push(...page);
    if (page.length < 20) break;
    start += 20;
  }
  return all;
}

export async function fetchMonument(id: string): Promise<Monument | null> {
  const res = await withRpcRetry(() =>
    readClient.readContract({
      address: CONTRACT_ADDRESS as Hex,
      functionName: FN_GET_MONUMENT,
      args: [id],
    }),
  );
  if (!res || typeof res !== 'object' || !(res as Record<string, unknown>).id) return null;
  return normalizeMonument(res);
}

export async function fetchStats(): Promise<Stats> {
  const res = (await withRpcRetry(() =>
    readClient.readContract({
      address: CONTRACT_ADDRESS as Hex,
      functionName: FN_GET_STATS,
      args: [],
    }),
  )) as Record<string, unknown>;
  return {
    monuments: Number(res?.monuments ?? 0),
    raised: Number(res?.raised ?? 0),
  };
}

// ----------------------------------------------------------------------------
// Writes
// ----------------------------------------------------------------------------
export async function sendPetition(client: WalletClient, tribute: string): Promise<Hex> {
  return (await client.writeContract({
    address: CONTRACT_ADDRESS as Hex,
    functionName: FN_PETITION,
    args: [tribute],
    value: 0n,
  })) as Hex;
}

export async function sendRaise(client: WalletClient, monumentId: string): Promise<Hex> {
  return (await client.writeContract({
    address: CONTRACT_ADDRESS as Hex,
    functionName: FN_RAISE,
    args: [monumentId],
    value: 0n,
  })) as Hex;
}

// ----------------------------------------------------------------------------
// Transaction polling. LEADER_TIMEOUT / VALIDATORS_TIMEOUT are NON-terminal.
// ----------------------------------------------------------------------------
const STATUS_NAME: Record<string, string> = {
  '1': 'PENDING',
  '2': 'PROPOSING',
  '3': 'COMMITTING',
  '4': 'REVEALING',
  '5': 'ACCEPTED',
  '6': 'UNDETERMINED',
  '7': 'FINALIZED',
  '8': 'CANCELED',
  '12': 'VALIDATORS_TIMEOUT',
  '13': 'LEADER_TIMEOUT',
};

export const statusName = (s: unknown): string =>
  STATUS_NAME[String(s)] ?? String(s).toUpperCase();

const TERMINAL = new Set(['ACCEPTED', 'FINALIZED', 'UNDETERMINED', 'CANCELED']);

export interface LeaderDraft {
  form?: string;
  tiers?: number;
  material?: string;
  crown?: string;
  inscription?: string;
  height_m?: number;
}

function pick(obj: unknown, key: string): unknown {
  if (obj instanceof Map) return obj.get(key);
  if (obj && typeof obj === 'object') return (obj as Record<string, unknown>)[key];
  return undefined;
}

export function extractLeaderDraft(tx: unknown): LeaderDraft | null {
  try {
    const receipts = pick(pick(tx, 'consensus_data'), 'leader_receipt');
    const first = Array.isArray(receipts) ? receipts[0] : receipts;
    const b64 = pick(pick(first, 'eq_outputs'), '0');
    if (typeof b64 !== 'string' || b64.length === 0) return null;
    const text = atob(b64);
    for (let i = text.length - 1; i >= 0; i--) {
      if (text[i] !== '{') continue;
      try {
        const obj = JSON.parse(text.slice(i));
        if (obj && typeof obj === 'object' && ('height_m' in obj || 'form' in obj)) {
          return obj as LeaderDraft;
        }
      } catch {
        /* keep scanning */
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function pollUntilDecided(
  client: WalletClient,
  hash: Hex,
  onUpdate?: (status: string, draft: LeaderDraft | null) => void,
): Promise<{ status: string; draft: LeaderDraft | null }> {
  let draft: LeaderDraft | null = null;
  for (let i = 0; i < 150; i++) {
    const tx = await client
      .getTransaction({ hash } as Parameters<typeof client.getTransaction>[0])
      .catch(() => null);
    const status = statusName(tx ? (tx as { status?: unknown }).status : 'PENDING');
    draft = (tx && extractLeaderDraft(tx)) ?? draft;
    onUpdate?.(status, draft);
    if (TERMINAL.has(status)) return { status, draft };
    await new Promise((r) => setTimeout(r, 8000));
  }
  return { status: 'TIMEOUT', draft };
}

export const shortAddr = (a: string): string =>
  a && a.length > 12 ? `${a.slice(0, 6)}...${a.slice(-4)}` : a;
