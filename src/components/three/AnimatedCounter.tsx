'use client';

import { useEffect, useRef, useState } from 'react';

interface AnimatedCounterProps {
  value: number | null | undefined;
  suffix?: string;
  decimals?: number;
  durationMs?: number;
}

/**
 * Compteur animé (transform/texte) lors d'un changement de maillot dans le vestiaire.
 * Affiche « En attente » si la valeur est absente (aucun chiffre inventé).
 */
export function AnimatedCounter({
  value,
  suffix = '',
  decimals = 0,
  durationMs = 650,
}: AnimatedCounterProps) {
  const [display, setDisplay] = useState<number | null>(
    typeof value === 'number' ? value : null
  );
  const prevRef = useRef<number>(typeof value === 'number' ? value : 0);

  useEffect(() => {
    if (typeof value !== 'number' || Number.isNaN(value)) {
      setDisplay(null);
      return;
    }

    const reducedMotion = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (reducedMotion) {
      setDisplay(value);
      prevRef.current = value;
      return;
    }

    const startVal = prevRef.current;
    const delta = value - startVal;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      // ease-out-cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + delta * eased;
      setDisplay(current);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
        prevRef.current = value;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs]);

  if (display === null) {
    return <span>En attente</span>;
  }

  const formatted =
    decimals > 0
      ? display.toFixed(decimals).replace('.', ',')
      : Math.round(display).toLocaleString('fr-FR');

  return (
    <span className="tabular-nums">
      {formatted}
      {suffix}
    </span>
  );
}
