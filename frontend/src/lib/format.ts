import type { Monument, MonumentForm, MonumentMaterial, MonumentCrown } from './contract';

export const shortAddr = (a: string): string =>
  a && a.length > 12 ? `${a.slice(0, 6)}...${a.slice(-4)}` : a;

export function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => false);
  }
  return Promise.resolve(false);
}

// Friendly error mapping for the full transaction lifecycle.
export function friendlyError(raw: unknown): string {
  const m = String(raw ?? '');
  if (/LackOfFundForMaxFee|insufficient funds|max fee/i.test(m)) {
    return 'Your wallet is below the fee reserve for AI transactions (mostly refunded). Claim test GEN at the faucet, then try again.';
  }
  if (/user rejected|rejected the request|denied|user denied/i.test(m)) {
    return 'You declined the signature. Nothing was submitted.';
  }
  if (/rate limit|429/i.test(m)) {
    return 'The network is throttling reads right now. Give it a moment and retry.';
  }
  if (/contract not found|not found at address/i.test(m)) {
    return 'No monument registry was found at the configured address on Bradbury. The deployment must be repaired.';
  }
  if (/execution reverted/i.test(m)) {
    return 'The chain rejected this action. The monument may already be raised, or the tribute is out of bounds.';
  }
  if (/timeout|congest/i.test(m)) {
    return 'Bradbury is congested. Your transaction is still being worked through consensus.';
  }
  if (/network|fetch|connection/i.test(m)) {
    return 'Network error reaching Bradbury. Check your connection and retry.';
  }
  return 'Something went wrong while talking to the chain. Try again in a moment.';
}

// Material -> approximate stone/metal color for the 3D monuments and chips.
export const MATERIAL_COLOR: Record<MonumentMaterial, string> = {
  GRANITE: '#8d96a3',
  BASALT: '#3a414c',
  MARBLE: '#d8dde4',
  SANDSTONE: '#c4a37a',
  BRONZE: '#a9743f',
  OBSIDIAN: '#15171c',
};

export const MATERIAL_ROUGHNESS: Record<MonumentMaterial, number> = {
  GRANITE: 0.78,
  BASALT: 0.85,
  MARBLE: 0.32,
  SANDSTONE: 0.9,
  BRONZE: 0.35,
  OBSIDIAN: 0.12,
};

export const MATERIAL_METALNESS: Record<MonumentMaterial, number> = {
  GRANITE: 0.08,
  BASALT: 0.05,
  MARBLE: 0.04,
  SANDSTONE: 0.02,
  BRONZE: 0.85,
  OBSIDIAN: 0.2,
};

export const FORM_LABEL: Record<MonumentForm, string> = {
  OBELISK: 'Obelisk',
  CAIRN: 'Cairn',
  ARCH: 'Arch',
  COLUMN: 'Column',
  STELE: 'Stele',
  ZIGGURAT: 'Ziggurat',
};

export const CROWN_LABEL: Record<MonumentCrown, string> = {
  NONE: 'Bare peak',
  FLAME: 'Flame',
  ORB: 'Orb',
  STAR: 'Star',
  BEACON: 'Beacon',
  LAUREL: 'Laurel',
};

export function titleCase(s: string): string {
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

export function safeColor(material: Monument['material']): string {
  if (material && material in MATERIAL_COLOR) {
    return MATERIAL_COLOR[material as MonumentMaterial];
  }
  return '#8d96a3';
}
