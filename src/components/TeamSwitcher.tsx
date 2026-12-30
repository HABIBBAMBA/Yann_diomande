'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { KITS } from '@/config/kits.config';

interface TeamSwitcherProps {
  activeSlug: string;
  /** Si fourni, utilise un callback local (ex: filtres sur /performances) au lieu de naviguer */
  onSelect?: (slug: string) => void;
  includeAllOption?: boolean;
  /** Si true, affiche uniquement le club actuel (Real Madrid) et la sélection (Côte d'Ivoire) */
  activeOnly?: boolean;
}

export function TeamSwitcher({
  activeSlug,
  onSelect,
  includeAllOption = false,
  activeOnly = false,
}: TeamSwitcherProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [fades, setFades] = useState({ left: false, right: false });

  const updateFades = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setFades((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right }
    );
  }, []);

  useEffect(() => {
    updateFades();
    window.addEventListener('resize', updateFades);
    return () => window.removeEventListener('resize', updateFades);
  }, [updateFades]);

  const orderedKits = (
    activeOnly
      ? [
          KITS.find((k) => k.slug === 'real-madrid'),
          KITS.find((k) => k.slug === 'cote-divoire'),
        ]
      : [
          KITS.find((k) => k.slug === 'real-madrid'),
          KITS.find((k) => k.slug === 'cote-divoire'),
          KITS.find((k) => k.slug === 'rb-leipzig'),
          KITS.find((k) => k.slug === 'leganes'),
        ]
  ).filter((k): k is (typeof KITS)[number] => Boolean(k));

  const maskGradient =
    fades.left && fades.right
      ? 'linear-gradient(to right, transparent, black 24px, black calc(100% - 28px), transparent)'
      : fades.right
        ? 'linear-gradient(to right, black calc(100% - 28px), transparent)'
        : fades.left
          ? 'linear-gradient(to right, transparent, black 24px)'
          : undefined;

  return (
    <div
      ref={scrollRef}
      onScroll={activeOnly ? undefined : updateFades}
      role="tablist"
      aria-label="Choisir une équipe"
      className={
        activeOnly
          ? 'grid w-full grid-cols-2 items-center gap-1 rounded-2xl border p-1 sm:inline-flex sm:w-auto'
          : 'flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto overscroll-x-contain rounded-2xl border p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
      }
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.04)',
        borderColor: 'rgba(255, 255, 255, 0.08)',
        maskImage: activeOnly ? undefined : maskGradient,
        WebkitMaskImage: activeOnly ? undefined : maskGradient,
      }}
    >
      {includeAllOption && (
        <button
          type="button"
          role="tab"
          aria-selected={activeSlug === 'all'}
          onClick={() => onSelect?.('all')}
          className="inline-flex min-h-10 shrink-0 snap-start items-center rounded-xl px-3 text-[0.82rem] font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 sm:px-3.5 sm:text-sm"
          style={{
            backgroundColor:
              activeSlug === 'all' ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
            color:
              activeSlug === 'all' ? 'var(--text-primary)' : 'var(--text-muted)',
            boxShadow:
              activeSlug === 'all'
                ? 'inset 0 1px 0 rgba(255, 255, 255, 0.14)'
                : 'none',
          }}
        >
          Toutes
        </button>
      )}

      {orderedKits.map((kit) => {
        const isActive = activeSlug === kit.slug;
        const href =
          kit.slug === 'cote-divoire' ? '/selection' : `/club/${kit.slug}`;

        const content = (
          <>
            {kit.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={kit.logoUrl}
                alt=""
                aria-hidden="true"
                className="h-4 w-4 shrink-0 object-contain"
                style={{ opacity: isActive ? 1 : 0.72 }}
              />
            ) : (
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: kit.palette.primary }}
              />
            )}
            <span className="truncate">{kit.teamName}</span>
            {isActive && (
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: kit.pageTheme.accent }}
              />
            )}
          </>
        );

        const commonStyle = {
          backgroundColor: isActive ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
          color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
          boxShadow: isActive
            ? 'inset 0 1px 0 rgba(255, 255, 255, 0.14)'
            : 'none',
        };

        const cls = activeOnly
          ? 'inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl px-2.5 text-[0.84rem] font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 hover:bg-white/[0.06] sm:min-h-10 sm:gap-2 sm:px-5 sm:text-sm'
          : 'inline-flex min-h-10 shrink-0 snap-start items-center gap-1.5 rounded-xl px-3 text-[0.82rem] font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 hover:bg-white/[0.06] sm:gap-2 sm:px-3.5 sm:text-sm';

        if (onSelect) {
          return (
            <button
              key={kit.slug}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelect(kit.slug)}
              className={cls}
              style={commonStyle}
            >
              {content}
            </button>
          );
        }

        return (
          <Link
            key={kit.slug}
            href={href}
            role="tab"
            aria-selected={isActive}
            className={cls}
            style={commonStyle}
          >
            {content}
          </Link>
        );
      })}
    </div>
  );
}
