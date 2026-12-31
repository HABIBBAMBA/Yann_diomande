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
      style={{ borderColor: 'var(--theme-border)' }}
    >
      {/* ==================== VERSION MOBILE (< 768px) : 2 cartes nettes sans superposition ==================== */}
      <div className="grid divide-y md:hidden" style={{ borderColor: 'var(--theme-border)' }}>
        <div
          className="relative overflow-hidden px-5 py-10"
          style={{ backgroundColor: '#082E22', color: '#F4F1EA' }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logos/cote-divoire.png"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute -right-4 top-1/2 h-40 w-40 -translate-y-1/2 select-none object-contain opacity-[0.16]"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-2" style={{ backgroundColor: '#F77F00' }} />
          <div className="relative z-10 space-y-3 pl-2">
            <p className="inline-flex items-center gap-2 font-[family-name:var(--font-mono)] text-[0.65rem] font-semibold uppercase tracking-[var(--tracking-mono)]" style={{ color: '#F77F00' }}>
              <Flag className="h-3.5 w-3.5" strokeWidth={1.75} />
              Sélection · N°10
            </p>
            <h2 className="font-display text-3xl font-bold leading-tight" style={{ color: '#F4F1EA' }}>
              Côte d’Ivoire
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: '#D8E2DC' }}>
              Vert émeraude et orange vif. De la première cape aux grands soirs de CAN et de Coupe du monde.
            </p>
            <p className="font-[family-name:var(--font-mono)] text-xs tabular-nums" style={{ color: '#FF9626' }}>
              {formatNumberOrPending(civMatches)} matchs · {formatNumberOrPending(civGoals)} buts
            </p>
            <div className="pt-1">
              <Link
                href="/selection"
                className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full border pe-4 ps-5 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.14em]"
                style={{ backgroundColor: '#F77F00', borderColor: '#F77F00', color: '#082E22' }}
              >
                <span>Explorer la sélection</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </Link>
            </div>
          </div>
        </div>

        <div
          className="relative overflow-hidden px-5 py-10"
          style={{ backgroundColor: '#F4F1EA', color: '#0B0D11' }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logos/real-madrid.png"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute -right-4 top-1/2 h-40 w-40 -translate-y-1/2 select-none object-contain opacity-[0.14]"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-2" style={{ backgroundColor: '#A67818' }} />
          <div className="relative z-10 space-y-3 pr-2">
            <p className="inline-flex items-center gap-2 font-[family-name:var(--font-mono)] text-[0.65rem] font-semibold uppercase tracking-[var(--tracking-mono)]" style={{ color: '#8F6512' }}>
              <Shield className="h-3.5 w-3.5" strokeWidth={1.75} />
              Club actuel · N°{clubNumber ?? 'API'}
            </p>
            <h2 className="font-display text-3xl font-bold leading-tight" style={{ color: '#0B0D11' }}>
              {clubName}
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: '#3F3A32' }}>
              Ivoire papier, sable chaud et or antique au Santiago Bernabéu.
            </p>
            <p className="font-[family-name:var(--font-mono)] text-xs tabular-nums" style={{ color: '#8F6512' }}>
              {formatNumberOrPending(clubMatches)} matchs · {formatNumberOrPending(clubGoals)} buts
            </p>
            <div className="pt-1">
              <Link
                href={`/club/${clubSlug}`}
                className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full border pe-4 ps-5 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.14em]"
                style={{ backgroundColor: '#082E22', borderColor: '#082E22', color: '#F4F1EA' }}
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
        {/* PANNEAU DROIT : REAL MADRID (Ivoire papier #F4F1EA + or antique #A67818) */}
        <div
          className="absolute inset-0 flex items-center justify-end px-6 sm:px-14 lg:px-20"
          style={{ backgroundColor: '#F4F1EA', color: '#0B0D11' }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logos/real-madrid.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute right-[10%] top-1/2 h-[82%] w-auto -translate-y-1/2 select-none object-contain opacity-[0.14]"
            loading="lazy"
            decoding="async"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-2" style={{ backgroundColor: '#A67818' }} />
          <div
            aria-hidden="true"
            className="font-display pointer-events-none absolute -bottom-8 end-8 select-none text-[clamp(4rem,12vw,10rem)] font-extrabold uppercase leading-[0.88] tracking-tighter"
            style={{ color: 'transparent', WebkitTextStroke: '1.5px rgba(11, 13, 17, 0.08)' }}
          >
            Madrid
          </div>
          <div className="relative z-10 max-w-sm space-y-4 text-end">
            <p className="inline-flex items-center justify-end gap-2 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[var(--tracking-mono)]" style={{ color: '#8F6512' }}>
              <Shield className="h-3.5 w-3.5" strokeWidth={1.75} />
              Club actuel · N°{clubNumber ?? 'API'}
            </p>
            <h2 className="font-display text-4xl font-bold leading-tight sm:text-5xl" style={{ color: '#0B0D11' }}>
              {clubName}
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: '#3F3A32' }}>
              Ivoire papier, sable chaud et or antique au Santiago Bernabéu.
            </p>
            <p className="font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums" style={{ color: '#8F6512' }}>
              {formatNumberOrPending(clubMatches)} matchs · {formatNumberOrPending(clubGoals)} buts
            </p>
            <div>
              <Link
                href={`/club/${clubSlug}`}
                className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full border pe-4 ps-5 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.14em]"
                style={{ backgroundColor: '#082E22', borderColor: '#082E22', color: '#F4F1EA' }}
              >
                <span>Explorer le club</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </Link>
            </div>
          </div>
        </div>

        {/* PANNEAU GAUCHE : CÔTE D'IVOIRE (Émeraude #082E22 + orange vif #F77F00) */}
        <div
          ref={leftPanelRef}
          className="absolute inset-0 flex items-center justify-start px-6 sm:px-14 lg:px-20"
          style={{
            backgroundColor: '#082E22',
            color: '#F4F1EA',
            clipPath: 'inset(0 50% 0 0)',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logos/cote-divoire.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute left-[10%] top-1/2 h-[80%] w-auto -translate-y-1/2 select-none object-contain opacity-[0.16]"
            loading="lazy"
            decoding="async"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-2.5" style={{ backgroundColor: '#F77F00' }} />
          <div
            aria-hidden="true"
            className="font-display pointer-events-none absolute -bottom-8 start-8 select-none text-[clamp(4rem,12vw,10rem)] font-extrabold uppercase leading-[0.88] tracking-tighter"
            style={{ color: 'transparent', WebkitTextStroke: '1.5px rgba(244, 241, 234, 0.09)' }}
          >
            Éléphants
          </div>
          <div className="relative z-10 max-w-sm space-y-4">
            <p className="inline-flex items-center gap-2 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[var(--tracking-mono)]" style={{ color: '#F77F00' }}>
              <Flag className="h-3.5 w-3.5" strokeWidth={1.75} />
              Sélection · N°10
            </p>
            <h2 className="font-display text-4xl font-bold leading-tight sm:text-5xl" style={{ color: '#F4F1EA' }}>
              Côte d’Ivoire
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: '#D8E2DC' }}>
              Vert émeraude et orange vif. De la première cape aux grands soirs de CAN et de Coupe du monde.
            </p>
            <p className="font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums" style={{ color: '#FF9626' }}>
              {formatNumberOrPending(civMatches)} matchs · {formatNumberOrPending(civGoals)} buts
            </p>
            <div>
              <Link
                href="/selection"
                className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full border pe-4 ps-5 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.14em]"
                style={{ backgroundColor: '#F77F00', borderColor: '#F77F00', color: '#082E22' }}
              >
                <span>Explorer la sélection</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </Link>
            </div>
          </div>
        </div>

        {/* Séparateur vertical net (zéro brouillard) */}
        <div
          ref={seamRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 z-10 w-px -translate-x-1/2"
          style={{ left: '50%', backgroundColor: '#A67818' }}
        />

        {/* Séparateur vertical + poignée nette 60 px + label Glisser */}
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
            className="h-full w-0.5"
            style={{ backgroundColor: '#F77F00' }}
          />
          <div className="absolute flex flex-col items-center gap-2">
            <span
              className="inline-flex h-14 w-14 items-center justify-center rounded-full border-2 transition-transform duration-150 active:scale-95"
              style={{
                backgroundColor: '#082E22',
                borderColor: '#F77F00',
                color: '#F4F1EA',
                boxShadow: 'var(--shadow-float)',
              }}
            >
              <span className="flex items-center gap-1">
                <ArrowLeft className="nudge-left h-4 w-4" strokeWidth={2} />
                <ArrowRight className="nudge-right h-4 w-4" strokeWidth={2} />
              </span>
            </span>
            <span
              className="rounded-full border px-3 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-[var(--tracking-mono)]"
              style={{
                backgroundColor: '#F4F1EA',
                borderColor: '#082E22',
                color: '#082E22',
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
