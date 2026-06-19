'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, Ruler, Landmark, Sparkles, ExternalLink } from 'lucide-react';
import {
  CONTRACT_ADDRESS,
  EXPLORER,
  FAUCET,
  IS_DEPLOYED,
  fetchAllMonuments,
  makeWalletClient,
  pollUntilDecided,
  sendPetition,
  sendRaise,
  type Hex,
  type Monument,
} from '@/lib/contract';
import { friendlyError, FORM_LABEL } from '@/lib/format';
import { useWallet } from '@/hooks/useWallet';
import { useTransaction } from '@/hooks/useTransaction';
import { useToasts } from '@/components/Toasts';
import BrandMonogram from '@/components/BrandMonogram';
import PlinthBar from '@/components/PlinthBar';
import PlazaCanvas from '@/components/PlazaCanvas';
import TributeComposer from '@/components/TributeComposer';
import MonumentCard from '@/components/MonumentCard';
import ConsensusStage from '@/components/ConsensusStage';
import ConfirmDialog from '@/components/ConfirmDialog';
import ErrorBoundary from '@/components/ErrorBoundary';
import Footer from '@/components/Footer';
import { EmptyPlaza, PlazaError, PlinthSkeleton } from '@/components/StateViews';

const POLL_MS = 90_000;
const CONFIRM_BODY =
  'This submits a transaction on Bradbury Testnet. Network fees apply. Continue?';

type Pending =
  | { kind: 'petition'; tribute: string }
  | { kind: 'raise'; monument: Monument }
  | null;

export default function Page() {
  const wallet = useWallet();
  const toasts = useToasts();
  const tx = useTransaction();

  const [monuments, setMonuments] = useState<Monument[]>([]);
  const [loading, setLoading] = useState(true);
  const [readError, setReadError] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [petitionBusy, setPetitionBusy] = useState(false);
  const [raisingId, setRaisingId] = useState<string | null>(null);
  const [justConfirmedId, setJustConfirmedId] = useState<string | null>(null);
  const [pendingRaiseId, setPendingRaiseId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Pending>(null);

  const inFlight = useRef(false);
  const composeRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null);

  const canWrite = !!wallet.address && wallet.onBradbury && IS_DEPLOYED;
  const needsWallet = !wallet.address;

  const load = useCallback(
    async (silent = false) => {
      if (!IS_DEPLOYED) {
        setLoading(false);
        return;
      }
      if (inFlight.current) return;
      if (!silent) setLoading(true);
      try {
        const list = await fetchAllMonuments();
        setMonuments(list);
        setReadError(false);
        setSelectedId((cur) => {
          if (cur && list.some((m) => m.id === cur)) return cur;
          const firstRaised = list.find((m) => m.status === 'RAISED');
          return firstRaised ? firstRaised.id : list[0]?.id ?? null;
        });
      } catch (e) {
        if (!silent) {
          setReadError(true);
          toasts.push({ kind: 'warn', title: 'Read failed', body: friendlyError(e) });
        }
      } finally {
        setLoading(false);
      }
    },
    [toasts],
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const id = setInterval(() => {
      if (!inFlight.current) load(true);
    }, POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  const stats = useMemo(() => {
    const total = monuments.length;
    const raised = monuments.filter((m) => m.status === 'RAISED');
    const heights = raised.map((m) => m.height_m);
    const tallest = heights.length ? Math.max(...heights) : 0;
    const totalH = heights.reduce((a, b) => a + b, 0);
    return { total, raised: raised.length, tallest, totalH };
  }, [monuments]);

  const selected = useMemo(
    () => monuments.find((m) => m.id === selectedId) ?? null,
    [monuments, selectedId],
  );
  const selectedRaised = selected && selected.status === 'RAISED' ? selected : null;

  // ---- petition flow (deterministic write) ------------------------------
  const runPetition = useCallback(
    async (tribute: string) => {
      if (!wallet.address) return;
      setPetitionBusy(true);
      inFlight.current = true;
      try {
        const client = makeWalletClient(wallet.address as Hex);
        const hash = await sendPetition(client, tribute);
        toasts.push({
          kind: 'info',
          title: 'Petition submitted',
          body: 'Opening a monument slot on-chain.',
          href: `${EXPLORER}/tx/${hash}`,
          hrefLabel: 'view tx',
        });
        await pollUntilDecided(client, hash);
        toasts.push({
          kind: 'good',
          title: 'Petition laid',
          body: 'A slot now awaits the Architect. Raise it from the plaza below.',
        });
        await load(true);
        wallet.refreshBalance();
        setTimeout(() => galleryRef.current?.scrollIntoView({ behavior: 'smooth' }), 300);
      } catch (e) {
        toasts.push({ kind: 'warn', title: 'Could not petition', body: friendlyError(e) });
      } finally {
        setPetitionBusy(false);
        inFlight.current = false;
      }
    },
    [wallet, toasts, load],
  );

  // ---- raise flow (AI consensus write) ----------------------------------
  const runRaise = useCallback(
    async (monument: Monument) => {
      if (!wallet.address) return;
      setRaisingId(monument.id);
      setPendingRaiseId(monument.id);
      setSelectedId(monument.id);
      inFlight.current = true;
      await tx.run({
        address: wallet.address as Hex,
        submit: (client) => sendRaise(client, monument.id),
        mapError: friendlyError,
        onConfirmed: async (status) => {
          if (status === 'ACCEPTED' || status === 'FINALIZED') {
            await load(true);
            wallet.refreshBalance();
            setJustConfirmedId(monument.id);
            setTimeout(() => setJustConfirmedId(null), 2000);
            toasts.push({
              kind: 'good',
              title: 'Monument raised',
              body: 'It now stands in the plaza, settled across validators.',
            });
          }
        },
        onError: (msg) => toasts.push({ kind: 'warn', title: 'Raise unsettled', body: msg }),
      });
      setRaisingId(null);
      setPendingRaiseId(null);
      inFlight.current = false;
      setTimeout(() => tx.reset(), 1400);
    },
    [wallet, tx, toasts, load],
  );

  const onConfirm = () => {
    const c = confirm;
    setConfirm(null);
    if (!c) return;
    if (c.kind === 'petition') runPetition(c.tribute);
    else runRaise(c.monument);
  };

  const scrollToCompose = () => composeRef.current?.scrollIntoView({ behavior: 'smooth' });

  const stageOpen =
    tx.state.phase === 'submitted' ||
    tx.state.phase === 'consensus' ||
    (tx.state.phase === 'confirmed' && !!pendingRaiseId);
  const stageBase = monuments.find((m) => m.id === pendingRaiseId) ?? selected;

  return (
    <ErrorBoundary>
      <main className="relative min-h-screen">
        {/* ===== HERO: the live monument IS the hero ===== */}
        <section className="relative h-[100svh] w-full overflow-hidden">
          <div className="plaza-night absolute inset-0" />
          <div className="absolute inset-0">
            {selected ? (
              <PlazaCanvas monument={selected} interactive />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <span className="font-mono text-xs uppercase tracking-[0.3em] text-stone-dim">
                  {loading ? 'reading the plaza...' : 'the plaza awaits its first stone'}
                </span>
              </div>
            )}
          </div>

          {/* floating brand top-left */}
          <div className="absolute left-4 top-4 z-20 sm:left-6 sm:top-6">
            <BrandMonogram />
          </div>

          {/* network chip top-right */}
          <div className="absolute right-4 top-4 z-20 hidden sm:right-6 sm:top-6 sm:block">
            <span className="inline-flex items-center gap-2 rounded-full border border-plaza-line bg-plaza-deep/60 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-stone-mute backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-torch animate-torch-flicker" />
              Bradbury Testnet
            </span>
          </div>

          {/* headline overlay */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-plaza-void via-plaza-void/70 to-transparent pb-28 pt-24">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className="max-w-2xl"
              >
                <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-torch">
                  on-chain monument architect
                </p>
                <h1 className="mt-3 font-display text-4xl leading-tight text-stone-pale sm:text-6xl">
                  Give a tribute a form that stands.
                </h1>
                <p className="mt-4 max-w-xl font-body text-base leading-relaxed text-stone-moon">
                  Describe who or what deserves remembrance. An Architect AI designs a buildable
                  parametric monument and raises it, here, in a plaza of stone that the chain keeps.
                </p>
                {selectedRaised && (
                  <div className="mt-5 flex flex-wrap items-center gap-3 font-mono text-xs text-stone-mute">
                    <span className="inline-flex items-center gap-1.5">
                      <Landmark size={13} strokeWidth={1.75} className="text-torch" />
                      {FORM_LABEL[selectedRaised.form as keyof typeof FORM_LABEL] ?? 'Monument'}
                    </span>
                    <span className="text-plaza-line">/</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Ruler size={13} strokeWidth={1.75} className="text-torch" />
                      {selectedRaised.height_m} m
                    </span>
                    {selectedRaised.inscription && (
                      <span className="hidden italic text-torch/80 sm:inline">
                        &ldquo;{selectedRaised.inscription}&rdquo;
                      </span>
                    )}
                  </div>
                )}
                <button
                  onClick={scrollToCompose}
                  className="pointer-events-auto mt-7 inline-flex items-center gap-2 rounded-full bg-torch px-6 py-3 font-body text-sm font-semibold text-plaza-void transition hover:bg-torch-bright"
                >
                  Petition a monument
                  <ArrowDown size={15} strokeWidth={2} />
                </button>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ===== STATS BAND (client-derived) ===== */}
        <section className="border-y border-plaza-line bg-plaza-deep/40">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px px-4 sm:grid-cols-4 sm:px-6">
            <Stat label="Monuments" value={stats.total} />
            <Stat label="Raised" value={stats.raised} />
            <Stat label="Tallest (m)" value={stats.tallest} />
            <Stat label="Total height (m)" value={stats.totalH} />
          </div>
        </section>

        {/* ===== TRIBUTE COMPOSER ===== */}
        <section ref={composeRef} className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <TributeComposer
            canWrite={canWrite}
            busy={petitionBusy}
            needsWallet={needsWallet}
            onConnect={wallet.connect}
            onSubmit={(tribute) => setConfirm({ kind: 'petition', tribute })}
          />
          {!IS_DEPLOYED && (
            <p className="mt-4 text-center font-body text-sm text-rose-300">
              The registry address is not configured yet.
            </p>
          )}
        </section>

        {/* ===== PLAZA GALLERY ===== */}
        <section ref={galleryRef} className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-torch">
                The standing plaza
              </p>
              <h2 className="mt-2 font-display text-3xl text-stone-pale">
                Monuments raised on this ground
              </h2>
            </div>
            <span className="hidden font-mono text-xs text-stone-dim sm:block">
              {stats.raised} standing / {stats.total} petitioned
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <PlinthSkeleton key={i} />
              ))}
            </div>
          ) : readError ? (
            <PlazaError onRetry={() => load()} explorerHref={`${EXPLORER}/address/${CONTRACT_ADDRESS}`} />
          ) : monuments.length === 0 ? (
            <EmptyPlaza onScrollToCompose={scrollToCompose} />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {monuments.map((m) => (
                <MonumentCard
                  key={m.id}
                  monument={m}
                  canWrite={canWrite}
                  raising={raisingId === m.id}
                  pending={pendingRaiseId === m.id}
                  justConfirmed={justConfirmedId === m.id}
                  needsWallet={needsWallet}
                  onConnect={wallet.connect}
                  onRaise={(mon) => setConfirm({ kind: 'raise', monument: mon })}
                  onSelect={(mon) => {
                    setSelectedId(mon.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              ))}
            </div>
          )}
        </section>

        {/* ===== HOW CAIRN WORKS ===== */}
        <section className="border-t border-plaza-line bg-plaza-deep/30 px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-5xl">
            <h2 className="font-display text-3xl text-stone-pale">How a monument comes to stand</h2>
            <ol className="mt-8 space-y-6">
              <Step
                n="01"
                title="You lay a petition"
                body="Name a person, place, moment, or idea. The tribute is recorded on-chain as an open slot, no AI yet, just intent set in stone."
                icon={<Landmark size={18} strokeWidth={1.75} />}
              />
              <Step
                n="02"
                title="The Architect designs"
                body="Raising the monument runs the Architect AI under validator consensus. It returns a buildable spec: a form, stacked tiers, a material, a crown, an inscription, and a real height in meters."
                icon={<Sparkles size={18} strokeWidth={1.75} />}
              />
              <Step
                n="03"
                title="Validators settle the height"
                body="Validators each design independently and must converge on the monument height in meters within tolerance. The categorical parts are reconciled deterministically, so the same monument is written for everyone."
                icon={<Ruler size={18} strokeWidth={1.75} />}
              />
            </ol>
            <a
              href={FAUCET}
              target="_blank"
              rel="noreferrer"
              className="mt-8 inline-flex items-center gap-2 font-body text-sm text-torch transition hover:text-torch-bright"
            >
              Need test GEN to build? Claim it at the faucet
              <ExternalLink size={13} strokeWidth={2} />
            </a>
          </div>
        </section>

        <Footer />
        <PlinthBar />
      </main>

      <ConsensusStage
        open={stageOpen}
        status={tx.state.liveStatus}
        draft={tx.state.draft}
        elapsed={tx.state.elapsed}
        hash={tx.state.hash}
        base={stageBase}
      />

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.kind === 'raise' ? 'Raise this monument' : 'Lay this petition'}
        body={CONFIRM_BODY}
        confirmLabel={confirm?.kind === 'raise' ? 'Raise it' : 'Lay it'}
        onConfirm={onConfirm}
        onCancel={() => setConfirm(null)}
      />
    </ErrorBoundary>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-plaza-void/40 px-4 py-6 text-center sm:py-8">
      <p className="font-mono text-3xl text-stone-pale sm:text-4xl">{value}</p>
      <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-stone-dim">{label}</p>
    </div>
  );
}

function Step({
  n,
  title,
  body,
  icon,
}: {
  n: string;
  title: string;
  body: string;
  icon: React.ReactNode;
}) {
  return (
    <li className="flex gap-5">
      <div className="flex shrink-0 flex-col items-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-plaza-line bg-plaza-slab/50 text-torch">
          {icon}
        </span>
        <span className="mt-2 font-mono text-[10px] tracking-widest text-stone-dim">{n}</span>
      </div>
      <div className="pt-1">
        <h3 className="font-display text-xl text-stone-pale">{title}</h3>
        <p className="mt-1.5 max-w-2xl font-body text-sm leading-relaxed text-stone-mute">{body}</p>
      </div>
    </li>
  );
}
