'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Flag, Shield } from 'lucide-react';
import { formatNumberOrPending } from '@/lib/stats/rating';
import { FluidSpring, projectMomentum, rubberband } from '@/lib/motion/spring';

interface SplitCurtainProps {
  civMatches: number | null;
  civGoals: number | null;
  clubName: string;
  clubSlug: string;
  clubNumber: number | null;
  clubMatches: number | null;
  clubGoals: number | null;
}

const MIN_PCT = 18;
const MAX_PCT = 82;

/**
 * Rideau comparatif interactif avec physique fluide :
 * - Suivi 1:1 respectant le point de saisie (aucun saut brutal au grab)
 * - Résistance élastique (rubber-banding) au-delà des bords 18 % / 82 %
 * - Conservation de la vélocité et projection d'élan au relâchement via ressort interruptible
 * - Version mobile (< 768px) en 2 cartes empilées propres sans superposition
 */
export function SplitCurtain({
  civMatches,
  civGoals,
  clubName,
  clubSlug,
  clubNumber,
  clubMatches,
  clubGoals,
}: SplitCurtainProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const leftPanelRef = useRef<HTMLDivElement>(null);
  const seamRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);

  const springRef = useRef<FluidSpring | null>(null);
  const draggingRef = useRef(false);
  const grabOffsetPctRef = useRef(0);
  const samplesRef = useRef<Array<{ pct: number; t: number }>>([]);
  const [ariaPercent, setAriaPercent] = useState(50);

  const writePercent = useCallback((pct: number) => {
    const safe = Math.max(4, Math.min(96, pct));
    if (leftPanelRef.current) {
      leftPanelRef.current.style.clipPath = `inset(0 ${100 - safe}% 0 0)`;
    }
    if (seamRef.current) {
      seamRef.current.style.left = `${safe}%`;
    }
    if (handleRef.current) {
      handleRef.current.style.left = `${safe}%`;
    }
  }, []);

  useEffect(() => {
    springRef.current = new FluidSpring(
      50,
      writePercent,
      (settled) => setAriaPercent(Math.round(Math.max(MIN_PCT, Math.min(MAX_PCT, settled))))
    );
    return () => springRef.current?.stop();
  }, [writePercent]);

  const toPercent = (clientX: number): number => {
    const el = containerRef.current;
    if (!el) return 50;
    const rect = el.getBoundingClientRect();
    return ((clientX - rect.left) / Math.max(rect.width, 1)) * 100;
  };

  const applyRubberband = (rawPct: number): number => {
    if (rawPct < MIN_PCT) {
      return MIN_PCT - rubberband(MIN_PCT - rawPct, 28, 0.55);
    }
    if (rawPct > MAX_PCT) {
      return MAX_PCT + rubberband(rawPct - MAX_PCT, 28, 0.55);
    }
    return rawPct;
  };

  const computeReleaseVelocity = (): number => {
    const samples = samplesRef.current;
    if (samples.length < 2) return 0;
    const first = samples[0];
    const last = samples[samples.length - 1];
    const dt = (last.t - first.t) / 1000;
    if (dt <= 0.004) return 0;
    return Math.max(-220, Math.min(220, (last.pct - first.pct) / dt));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const spring = springRef.current;
    if (!spring) return;
    // Interruptibilité immédiate : arrête tout ressort en vol à la position courante
    spring.stop();
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);

    const pointerPct = toPercent(e.clientX);
    grabOffsetPctRef.current = pointerPct - spring.value;
    // Si l'utilisateur clique directement sur la poignée, garde exactement l'offset de saisie ;
    // s'il clique ailleurs, saute vers ce point.
    if (Math.abs(grabOffsetPctRef.current) > 8) {
      grabOffsetPctRef.current = 0;
      const next = applyRubberband(pointerPct);
      spring.jumpTo(next);
      samplesRef.current = [{ pct: next, t: e.timeStamp }];
    } else {
      samplesRef.current = [{ pct: spring.value, t: e.timeStamp }];
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || !springRef.current) return;
    const rawPct = toPercent(e.clientX) - grabOffsetPctRef.current;
    const next = applyRubberband(rawPct);
    springRef.current.jumpTo(next);

    const now = e.timeStamp;
    samplesRef.current.push({ pct: next, t: now });
    while (samplesRef.current.length > 5 || (samplesRef.current.length > 1 && now - samplesRef.current[0].t > 120)) {
      samplesRef.current.shift();
    }
  };

  const handlePointerUp = () => {
    if (!draggingRef.current || !springRef.current) return;
    draggingRef.current = false;
    const releaseVel = computeReleaseVelocity();
    const current = springRef.current.value;
    const projected = current + projectMomentum(releaseVel, 0.992);
    const clampedTarget = Math.max(MIN_PCT, Math.min(MAX_PCT, projected));
    const hasMomentum = Math.abs(releaseVel) > 25;
    springRef.current.animateTo(
      clampedTarget,
      { dampingRatio: hasMomentum ? 0.84 : 1.0, response: 0.36, epsilon: 0.08 },
      releaseVel
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const spring = springRef.current;
    if (!spring) return;
    let target: number | null = null;
    if (e.key === 'ArrowLeft') target = Math.max(MIN_PCT, spring.value - 8);
    if (e.key === 'ArrowRight') target = Math.min(MAX_PCT, spring.value + 8);
    if (e.key === 'Home') target = MIN_PCT;
    if (e.key === 'End') target = MAX_PCT;
    if (target !== null) {
      e.preventDefault();
      spring.animateTo(target, { dampingRatio: 1.0, response: 0.34, epsilon: 0.08 });
    }
  };

  return (
    <section
      aria-label="Comparatif Côte d’Ivoire et club actuel"
      className="relative w-full overflow-hidden border-y"
      style={{ borderColor: 'rgba(224, 184, 101, 0.35)' }}
    >
      {/* ==================== VERSION MOBILE (< 768px) : 2 cartes nettes sans superposition ==================== */}
      <div className="grid divide-y divide-white/10 md:hidden">
        <div
          className="relative overflow-hidden px-5 py-10"
          style={{ backgroundColor: '#07231C', color: '#F5F2EA' }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logos/cote-divoire.png"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute -right-4 top-1/2 h-40 w-40 -translate-y-1/2 select-none object-contain opacity-[0.18]"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 flex w-1.5 flex-col">
            <div className="flex-1" style={{ backgroundColor: '#FF8A1F' }} />
            <div className="flex-1" style={{ backgroundColor: '#F5F2EA' }} />
            <div className="flex-1" style={{ backgroundColor: '#12B76A' }} />
          </div>
          <div className="relative z-10 space-y-3 pl-2">
            <p className="inline-flex items-center gap-2 font-[family-name:var(--font-mono)] text-[0.65rem] font-semibold uppercase tracking-[var(--tracking-mono)]" style={{ color: '#FF8A1F' }}>
              <Flag className="h-3.5 w-3.5" strokeWidth={1.75} />
              Sélection · N°10
            </p>
            <h2 className="font-display text-3xl font-semibold leading-tight" style={{ color: '#F5F2EA' }}>
              Côte d’Ivoire
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: 'rgba(245, 242, 234, 0.82)' }}>
              Orange, blanc et vert. De la première cape aux grands soirs de CAN et de Coupe du monde.
            </p>
            <p className="font-[family-name:var(--font-mono)] text-xs tabular-nums" style={{ color: '#F7E7B4' }}>
              {formatNumberOrPending(civMatches)} matchs · {formatNumberOrPending(civGoals)} buts
            </p>
            <div className="pt-1">
              <Link
                href="/selection"
                className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full border pe-4 ps-5 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.14em]"
                style={{ backgroundColor: '#FF8A1F', borderColor: 'rgba(255, 255, 255, 0.45)', color: '#07231C' }}
              >
                <span>Explorer la sélection</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </Link>
            </div>
          </div>
        </div>

        <div
          className="relative overflow-hidden px-5 py-10"
          style={{ backgroundColor: '#0A0B10', color: '#F5F2EA' }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logos/real-madrid.png"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute -right-4 top-1/2 h-40 w-40 -translate-y-1/2 select-none object-contain opacity-[0.15]"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-1" style={{ backgroundColor: '#F5F2EA' }} />
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-1 w-0.5" style={{ backgroundColor: '#E0B865' }} />
          <div className="relative z-10 space-y-3">
            <p className="inline-flex items-center gap-2 font-[family-name:var(--font-mono)] text-[0.65rem] font-semibold uppercase tracking-[var(--tracking-mono)]" style={{ color: '#F2C75C' }}>
              <Shield className="h-3.5 w-3.5" strokeWidth={1.75} />
              Club actuel · N°{clubNumber ?? 'API'}
            </p>
            <h2 className="font-display text-3xl font-semibold leading-tight" style={{ color: '#F5F2EA' }}>
              {clubName}
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: 'rgba(245, 242, 234, 0.80)' }}>
              Blanc pur, noir profond et finitions dorées au Santiago Bernabéu.
            </p>
            <p className="font-[family-name:var(--font-mono)] text-xs tabular-nums" style={{ color: '#F2C75C' }}>
              {formatNumberOrPending(clubMatches)} matchs · {formatNumberOrPending(clubGoals)} buts
            </p>
            <div className="pt-1">
              <Link
                href={`/club/${clubSlug}`}
                className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full border pe-4 ps-5 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.14em]"
                style={{ background: 'var(--grad-gold)', borderColor: 'rgba(247, 231, 180, 0.5)', color: '#0A0B10' }}
              >
                <span>Explorer le club</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== VERSION TABLETTE & BUREAU (>= 768px) : rideau fluide à ressort ==================== */}
      <div
        ref={containerRef}
        className="relative hidden h-[480px] w-full select-none md:block lg:h-[520px]"
        style={{ touchAction: 'pan-y' }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {/* PANNEAU DROIT : REAL MADRID */}
        <div
          className="absolute inset-0 flex items-center justify-end px-6 sm:px-14 lg:px-20"
          style={{ backgroundColor: '#0A0B10', color: '#F5F2EA' }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logos/real-madrid.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute right-[10%] top-1/2 h-[82%] w-auto -translate-y-1/2 select-none object-contain opacity-[0.16]"
            loading="lazy"
            decoding="async"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-1.5" style={{ backgroundColor: '#F5F2EA' }} />
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-1.5 w-0.5" style={{ backgroundColor: '#E0B865' }} />
          <div aria-hidden="true" className="font-display outline-watermark absolute -bottom-8 end-8 text-[clamp(4rem,12vw,10rem)] italic">
            Madrid
          </div>
          <div className="relative z-10 max-w-sm space-y-4 text-end">
            <p className="inline-flex items-center justify-end gap-2 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[var(--tracking-mono)]" style={{ color: '#F2C75C' }}>
              <Shield className="h-3.5 w-3.5" strokeWidth={1.75} />
              Club actuel · N°{clubNumber ?? 'API'}
            </p>
            <h2 className="font-display text-4xl font-semibold leading-tight sm:text-5xl" style={{ color: '#F5F2EA' }}>
              {clubName}
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: 'rgba(245, 242, 234, 0.80)' }}>
              Blanc pur, noir profond et finitions dorées au Santiago Bernabéu.
            </p>
            <p className="font-[family-name:var(--font-mono)] text-xs tabular-nums" style={{ color: '#F2C75C' }}>
              {formatNumberOrPending(clubMatches)} matchs · {formatNumberOrPending(clubGoals)} buts
            </p>
            <div>
              <Link
                href={`/club/${clubSlug}`}
                className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full border pe-4 ps-5 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.14em]"
                style={{ background: 'var(--grad-gold)', borderColor: 'rgba(247, 231, 180, 0.5)', color: '#0A0B10' }}
              >
                <span>Explorer le club</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </Link>
            </div>
          </div>
        </div>

        {/* PANNEAU GAUCHE : CÔTE D'IVOIRE */}
        <div
          ref={leftPanelRef}
          className="absolute inset-0 flex items-center justify-start px-6 sm:px-14 lg:px-20"
          style={{
            backgroundColor: '#07231C',
            color: '#F5F2EA',
            clipPath: 'inset(0 50% 0 0)',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logos/cote-divoire.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute left-[10%] top-1/2 h-[80%] w-auto -translate-y-1/2 select-none object-contain opacity-[0.20]"
            loading="lazy"
            decoding="async"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 flex w-2 flex-col">
            <div className="flex-1" style={{ backgroundColor: '#FF8A1F' }} />
            <div className="flex-1" style={{ backgroundColor: '#F5F2EA' }} />
            <div className="flex-1" style={{ backgroundColor: '#12B76A' }} />
          </div>
          <div aria-hidden="true" className="font-display outline-watermark absolute -bottom-8 start-8 text-[clamp(4rem,12vw,10rem)] italic">
            Éléphants
          </div>
          <div className="relative z-10 max-w-sm space-y-4">
            <p className="inline-flex items-center gap-2 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[var(--tracking-mono)]" style={{ color: '#FF8A1F' }}>
              <Flag className="h-3.5 w-3.5" strokeWidth={1.75} />
              Sélection · N°10
            </p>
            <h2 className="font-display text-4xl font-semibold leading-tight sm:text-5xl" style={{ color: '#F5F2EA' }}>
              Côte d’Ivoire
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: 'rgba(245, 242, 234, 0.82)' }}>
              Orange, blanc et vert. De la première cape aux grands soirs de CAN et de Coupe du monde.
            </p>
            <p className="font-[family-name:var(--font-mono)] text-xs tabular-nums" style={{ color: '#F7E7B4' }}>
              {formatNumberOrPending(civMatches)} matchs · {formatNumberOrPending(civGoals)} buts
            </p>
            <div>
              <Link
                href="/selection"
                className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full border pe-4 ps-5 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.14em]"
                style={{ backgroundColor: '#FF8A1F', borderColor: 'rgba(255, 255, 255, 0.45)', color: '#07231C' }}
              >
                <span>Explorer la sélection</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </Link>
            </div>
          </div>
        </div>

        {/* Fondu doux de jonction */}
        <div
          ref={seamRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 z-10 w-[160px] -translate-x-1/2"
          style={{
            left: '50%',
            background:
              'linear-gradient(90deg, rgba(7,35,28,0) 0%, rgba(10,12,18,0.48) 50%, rgba(10,11,16,0) 100%)',
          }}
        />

        {/* Séparateur vertical + poignée glass 64 px + label Glisser */}
        <div
          ref={handleRef}
          role="slider"
          tabIndex={0}
          aria-label="Glisser pour comparer Côte d'Ivoire et Real Madrid"
          aria-valuemin={MIN_PCT}
          aria-valuemax={MAX_PCT}
          aria-valuenow={ariaPercent}
          aria-valuetext={`${ariaPercent} % Côte d’Ivoire, ${100 - ariaPercent} % ${clubName}`}
          onPointerDown={handlePointerDown}
          onKeyDown={handleKeyDown}
          className="absolute inset-y-0 z-20 flex -translate-x-1/2 cursor-ew-resize items-center justify-center rounded-full"
          style={{ left: '50%', touchAction: 'none' }}
        >
          <div
            className="h-full w-px"
            style={{
              background:
                'linear-gradient(180deg, transparent, #E0B865 20%, #F7E7B4 50%, #E0B865 80%, transparent)',
            }}
          />
          <div className="absolute flex flex-col items-center gap-2.5">
            <span
              className="pulse-gold glass-material inline-flex h-16 w-16 items-center justify-center rounded-full border transition-transform duration-150 active:scale-95"
              style={{
                borderColor: 'rgba(255, 255, 255, 0.28)',
                color: '#F3D27A',
                boxShadow: 'var(--shadow-float)',
              }}
            >
              <span className="flex items-center gap-1">
                <ArrowLeft className="nudge-left h-4 w-4" strokeWidth={1.75} />
                <ArrowRight className="nudge-right h-4 w-4" strokeWidth={1.75} />
              </span>
            </span>
            <span
              className="glass-material rounded-full border px-3 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-medium uppercase tracking-[var(--tracking-mono)]"
              style={{
                borderColor: 'rgba(245, 242, 234, 0.16)',
                color: 'var(--text-primary)',
              }}
            >
              Glisser
            </span>
          </div>
        </div>
      </div>

      <div className="rule-gold w-full" aria-hidden="true" />
    </section>
  );
}
