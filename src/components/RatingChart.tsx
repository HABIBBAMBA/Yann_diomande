'use client';

import { useState } from 'react';
import { Activity, ArrowRight } from 'lucide-react';
import { formatDateFr, formatRatingFr, getRatingStyles } from '@/lib/stats/rating';
import { RatingBadge } from './RatingBadge';

interface RatingPoint {
  id: string;
  date: string;
  opponent: string;
  rating: number;
  scoreDisplay: string | null;
}

interface RatingChartProps {
  points: RatingPoint[];
  accentColor?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
}

/**
 * Courbe SVG interactive nette (zéro dégradé brumeux) :
 * - Clic / survol sur chaque point pour lire immédiatement le match exact
 * - Note affichée directement au-dessus de chaque point
 * - Lignes de repère colorées (6 moyen, 7 bon, 8 très fort)
 * - Action utile quand aucune note n'est encore publiée pour l'équipe filtrée
 */
export function RatingChart({
  points,
  accentColor = '#F77F00',
  emptyActionLabel,
  onEmptyAction,
}: RatingChartProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (points.length === 0) {
    return (
      <div className="surface-card flex h-full flex-col items-center justify-center rounded-[var(--radius-xl)] px-6 py-12 text-center">
        <span
          className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
          style={{
            backgroundColor: 'var(--theme-chip-bg)',
            color: 'var(--theme-accent)',
          }}
        >
          <Activity className="h-5 w-5" strokeWidth={2} />
        </span>
        <p
          className="font-display text-xl font-bold"
          style={{ color: 'var(--text-primary)' }}
        >
          Notes pas encore publiées
        </p>
        <p
          className="mt-1.5 max-w-sm text-xs leading-relaxed"
          style={{ color: 'var(--text-muted)' }}
        >
          Les notes détaillées de cette sélection ou période apparaîtront ici dès leur publication.
        </p>
        {emptyActionLabel && onEmptyAction && (
          <button
            type="button"
            onClick={onEmptyAction}
            className="press-scale mt-5 inline-flex min-h-10 items-center gap-2 rounded-full px-5 text-xs font-semibold transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--theme-gold-fill)',
              color: 'var(--theme-on-gold)',
            }}
          >
            <span>{emptyActionLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    );
  }

  const activePoint =
    points.find((p) => p.id === selectedId) ?? points[points.length - 1];

  const width = 680;
  const height = 240;
  const padL = 36;
  const padR = 24;
  const padT = 30;
  const padB = 38;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const minY = 5;
  const maxY = 10;

  const getX = (index: number) =>
    points.length === 1
      ? padL + chartW / 2
      : padL + (index / (points.length - 1)) * chartW;
  const getY = (rating: number) =>
    padT +
    ((maxY - Math.min(maxY, Math.max(minY, rating))) / (maxY - minY)) * chartH;

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(pt.rating).toFixed(1)}`)
    .join(' ');

  const thresholds = [
    { value: 8, color: 'var(--rating-gold)', label: '8' },
    { value: 7, color: 'var(--rating-green)', label: '7' },
    { value: 6, color: 'var(--rating-orange)', label: '6' },
  ];

  const showEveryLabel = points.length <= 12;

  return (
    <div className="surface-card flex h-full flex-col justify-between rounded-[var(--radius-xl)] p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3
            className="font-display text-lg font-bold tracking-tight sm:text-xl"
            style={{ color: 'var(--text-primary)' }}
          >
            Courbe des notes
          </h3>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
            {points.length} match{points.length > 1 ? 's' : ''} noté{points.length > 1 ? 's' : ''} · touche un point pour le détail
          </p>
        </div>

        {activePoint && (
          <div
            className="flex items-center gap-3 rounded-xl border px-3 py-2"
            style={{
              backgroundColor: 'var(--theme-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <div className="text-right">
              <p
                className="text-xs font-bold leading-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                {activePoint.opponent}
                {activePoint.scoreDisplay ? ` (${activePoint.scoreDisplay})` : ''}
              </p>
              <p
                className="font-[family-name:var(--font-mono)] text-[0.65rem] tabular-nums"
                style={{ color: 'var(--text-muted)' }}
              >
                {formatDateFr(activePoint.date)}
              </p>
            </div>
            <RatingBadge rating={activePoint.rating} size="sm" />
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full select-none"
        role="img"
        aria-label={`Courbe des notes sur ${points.length} matchs`}
      >
        {/* Repères horizontaux */}
        {thresholds.map((t) => {
          const y = getY(t.value);
          return (
            <g key={t.value}>
              <line
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke={t.color}
                strokeOpacity={0.38}
                strokeWidth={1}
                strokeDasharray="4 4"
              />
              <text
                x={padL - 10}
                y={y + 4}
                textAnchor="end"
                fontSize={11}
                fontWeight={600}
                fill="var(--text-muted)"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {t.label}
              </text>
            </g>
          );
        })}

        {/* Axe de base */}
        <line
          x1={padL}
          x2={width - padR}
          y1={padT + chartH}
          y2={padT + chartH}
          stroke="var(--theme-border)"
          strokeWidth={1.5}
        />

        {/* Ligne de courbe nette */}
        {points.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke={accentColor}
            strokeWidth={3}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {/* Points cliquables avec note affichée directement */}
        {points.map((pt, i) => {
          const cx = getX(i);
          const cy = getY(pt.rating);
          const tone = getRatingStyles(pt.rating);
          const isSelected = activePoint?.id === pt.id;
          return (
            <g
              key={pt.id}
              className="cursor-pointer"
              onMouseEnter={() => setSelectedId(pt.id)}
              onClick={() => setSelectedId(pt.id)}
            >
              {/* Zone tactile invisible élargie */}
              <circle cx={cx} cy={cy} r={18} fill="transparent" />

              {isSelected && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={12}
                  fill={tone.color}
                  fillOpacity={0.18}
                />
              )}

              <circle
                cx={cx}
                cy={cy}
                r={isSelected ? 7.5 : 5.5}
                fill="var(--theme-surface-card)"
                stroke={tone.color}
                strokeWidth={isSelected ? 3 : 2.5}
              />

              {(showEveryLabel || isSelected) && (
                <text
                  x={cx}
                  y={cy - 12}
                  textAnchor="middle"
                  fontSize={isSelected ? 12 : 10.5}
                  fontWeight={isSelected ? 800 : 700}
                  fill={isSelected ? 'var(--text-primary)' : 'var(--text-secondary)'}
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {formatRatingFr(pt.rating)}
                </text>
              )}

              <text
                x={cx}
                y={padT + chartH + 20}
                textAnchor="middle"
                fontSize={10}
                fontWeight={isSelected ? 700 : 500}
                fill={isSelected ? 'var(--text-primary)' : 'var(--text-muted)'}
              >
                {pt.date.slice(8, 10)}/{pt.date.slice(5, 7)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
