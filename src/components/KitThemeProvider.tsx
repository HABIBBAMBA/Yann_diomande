'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getKitBySlug, type KitConfig } from '@/config/kits.config';

interface KitThemeContextValue {
  activeSlug: string;
  activeKit: KitConfig;
  setActiveSlug: (slug: string) => void;
}

const KitThemeContext = createContext<KitThemeContextValue | null>(null);

function applyThemeToDocument(kit: KitConfig) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const t = kit.pageTheme;

  root.style.setProperty('--theme-bg', t.bg);
  root.style.setProperty('--theme-bg-alt', t.bgAlt);
  root.style.setProperty('--theme-surface', t.surface);
  root.style.setProperty('--theme-surface-card', t.surfaceRaised);
  root.style.setProperty('--theme-surface-raised', t.surfaceRaised);
  root.style.setProperty('--theme-panel-alt', t.panelAlt);
  root.style.setProperty('--theme-surface-tint', t.surfaceTint);
  root.style.setProperty('--theme-border', t.border);
  root.style.setProperty('--theme-border-strong', t.borderStrong);
  root.style.setProperty('--theme-accent', t.accent);
  root.style.setProperty('--theme-accent-fill', t.accentFill);
  root.style.setProperty('--theme-accent-2', t.accentAlt);
  root.style.setProperty('--theme-gold', t.gold);
  root.style.setProperty('--theme-gold-fill', t.goldFill);
  root.style.setProperty('--theme-on-accent', t.onAccent);
  root.style.setProperty('--theme-on-gold', t.onGold);

  root.style.setProperty('--text-primary', t.textPrimary);
  root.style.setProperty('--text-secondary', t.textSecondary);
  root.style.setProperty('--text-muted', t.textMuted);
  root.style.setProperty('--text-faint', t.textFaint);

  root.style.setProperty('--theme-chip-bg', t.chipBg);
  root.style.setProperty('--theme-chip-active-bg', t.chipActiveBg);
  root.style.setProperty('--theme-chip-active-fg', t.chipActiveFg);
  root.style.setProperty('--theme-header-bg', t.headerBg);
  root.style.setProperty('--theme-watermark-stroke', t.watermarkStroke);

  root.style.setProperty('--surface-sunken', t.bgAlt);
  root.style.setProperty('--surface-base', t.surface);
  root.style.setProperty('--surface-raised', t.surfaceRaised);
  root.style.setProperty('--surface-overlay', t.surfaceTint);
  root.style.setProperty('--border-subtle', t.border);
  root.style.setProperty('--border-default', t.border);
  root.style.setProperty('--border-strong', t.borderStrong);
  root.style.setProperty('--accent', t.accent);
  root.style.setProperty('--gold-accent', t.gold);
  root.style.setProperty('--kit-primary', kit.palette.primary);
  root.style.setProperty('--kit-secondary', kit.palette.secondary);
  root.style.setProperty('--kit-accent', kit.palette.accent);
  root.dataset.kit = kit.slug;
  root.dataset.themeMode = t.mode;
}

export function KitThemeProvider({
  initialSlug = 'real-madrid',
  children,
}: {
  initialSlug?: string;
  children: React.ReactNode;
}) {
  const [activeSlug, setActiveSlugState] = useState(initialSlug);
  const [waveKey, setWaveKey] = useState(0);
  const firstMountRef = useRef(true);
  const activeKit = useMemo(() => getKitBySlug(activeSlug), [activeSlug]);

  const setActiveSlug = useCallback((slug: string) => {
    setActiveSlugState((prev) => {
      if (prev === slug) return prev;
      return slug;
    });
  }, []);

  useEffect(() => {
    applyThemeToDocument(activeKit);
    if (firstMountRef.current) {
      firstMountRef.current = false;
      return;
    }
    setWaveKey((k) => k + 1);
  }, [activeKit]);

  const value = useMemo(
    () => ({ activeSlug, activeKit, setActiveSlug }),
    [activeSlug, activeKit, setActiveSlug]
  );

  return (
    <KitThemeContext.Provider value={value}>
      {/* Vague lumineuse radiale subtile lors d'un changement de maillot */}
      {waveKey > 0 && <div key={waveKey} aria-hidden="true" className="theme-wave" />}
      {children}
    </KitThemeContext.Provider>
  );
}

export function useKitTheme() {
  const ctx = useContext(KitThemeContext);
  if (!ctx) {
    throw new Error('useKitTheme doit être utilisé dans un <KitThemeProvider>.');
  }
  return ctx;
}

/** Synchronise automatiquement la couleur de toute la page à l'ouverture d'une route équipe. */
export function KitThemeSync({ slug }: { slug: string }) {
  const { setActiveSlug } = useKitTheme();
  useEffect(() => {
    setActiveSlug(slug);
  }, [slug, setActiveSlug]);
  return null;
}
