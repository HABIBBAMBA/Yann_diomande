'use client';

import { Activity } from 'lucide-react';
import { formatDateFr, formatRatingFr, getRatingStyles } from '@/lib/stats/rating';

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
}

/**
 * Courbe SVG stricte « Zéro Dégradé » (aplats solides + lignes de repère 6 / 7 / 8).
 */
export function RatingChart({
  points,
  accentColor = 'var(--kit-secondary)',
}: RatingChartProps) {
  if (points.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center rounded-xl border px-6 py-10 text-center"
        style={{
          backgroundColor: 'var(--surface-base)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <Activity
          className="mb-3 h-6 w-6"
          strokeWidth={1.5}
          style={{ color: 'var(--text-muted)' }}
        />
        <p
          className="text-sm font-medium"
          style={{ color: 'var(--text-primary)' }}
        >
          Courbe des notes en attente
        </p>
        <p
          className="mt-1 max-w-md text-xs"
          style={{ color: 'var(--text-muted)' }}
        >
          Aucune note chiffrée sur cette période pour le moment. Les notes
          s’affichent dès leur publication.
        </p>
      </div>
    );
  }

  const width = 680;
  const height = 220;
  const padL = 38;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const minY = 4;
  const maxY = 10;

  const getX = (index: number) =>
    points.length === 1
      ? padL + chartW / 2
      : padL + (index / (points.length - 1)) * chartW;
  const getY = (rating: number) =>
    padT + ((maxY - Math.min(maxY, Math.max(minY, rating))) / (maxY - minY)) * chartH;

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(pt.rating).toFixed(1)}`)
    .join(' ');

  const thresholds = [
    { value: 8, color: 'var(--rating-gold)', label: '8' },
    { value: 7, color: 'var(--rating-green)', label: '7' },
    { value: 6, color: 'var(--rating-orange)', label: '6' },
  ];

  return (
    <div
      className="rounded-xl border p-4"
      style={{
        backgroundColor: 'var(--surface-base)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3
          className="text-sm font-semibold"
          style={{ color: 'var(--text-primary)' }}
        >
          Évolution des notes sur la période
        </h3>
        <div
          className="flex items-center gap-3 text-xs tabular-nums"
          style={{ color: 'var(--text-muted)' }}
        >
          <span>{points.length} match(s) noté(s)</span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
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
                strokeOpacity={0.35}
                strokeWidth={1}
                strokeDasharray="4 4"
              />
              <text
                x={padL - 10}
                y={y + 4}
                textAnchor="end"
                fontSize={11}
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
          stroke="var(--border-default)"
          strokeWidth={1}
        />

        {/* Ligne de courbe solide */}
        {points.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke={accentColor}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {/* Points colorés selon le barème de note */}
        {points.map((pt, i) => {
          const cx = getX(i);
          const cy = getY(pt.rating);
          const tone = getRatingStyles(pt.rating);
          return (
            <g key={pt.id}>
              <circle
                cx={cx}
                cy={cy}
                r={6}
                fill="var(--surface-base)"
                stroke={tone.color}
                strokeWidth={2.5}
              />
              <title>
                {`${formatDateFr(pt.date)} — ${pt.opponent}${pt.scoreDisplay ? ` (${pt.scoreDisplay})` : ''} : ${formatRatingFr(pt.rating)}/10`}
              </title>
              <text
                x={cx}
                y={padT + chartH + 18}
                textAnchor="middle"
                fontSize={10}
                fill="var(--text-muted)"
              >
                {pt.date.slice(5)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
