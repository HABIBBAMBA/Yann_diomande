import { formatRatingFr, getRatingStyles, type RatingTone } from '@/lib/stats/rating';

interface RatingBadgeProps {
  rating: number | null | undefined;
  source?: string | null;
  size?: 'sm' | 'md' | 'xl';
}

const GLOW_BY_TONE: Record<RatingTone, string> = {
  red: 'var(--rating-red-glow)',
  orange: 'var(--rating-orange-glow)',
  green: 'var(--rating-green-glow)',
  gold: 'var(--rating-gold-glow)',
  pending: 'none',
};

export function RatingBadge({
  rating,
  source,
  size = 'md',
}: RatingBadgeProps) {
  const styles = getRatingStyles(rating);
  const formatted = formatRatingFr(rating);
  const isGold = styles.tone === 'gold';
  const hasRating = typeof rating === 'number' && !Number.isNaN(rating);
  const progressRatio = hasRating ? Math.max(0, Math.min(1, rating / 10)) : 0;
  const ariaLabel = hasRating
    ? `Note ${formatted} sur 10, ${styles.label}${source ? `, source ${source}` : ''}`
    : 'Note en attente de publication';

  if (size === 'xl') {
    return (
      <div
        aria-label={ariaLabel}
        className={`inline-flex w-full flex-col items-start rounded-[var(--radius-lg)] border px-5 py-4 backdrop-blur-md sm:w-auto sm:min-w-[210px] sm:px-6 sm:py-5 ${isGold ? 'pulse-gold' : ''}`}
        style={{
          backgroundColor: styles.bg,
          borderColor: styles.border,
          boxShadow: GLOW_BY_TONE[styles.tone],
        }}
      >
        <div className="flex items-baseline gap-1.5">
          <span
            className="font-[family-name:var(--font-mono)] font-bold leading-none tracking-tight tabular-nums"
            style={{
              fontSize: hasRating ? 'clamp(2.4rem, 5vw, 4rem)' : 'clamp(1.6rem, 3vw, 2.2rem)',
              color: styles.color,
            }}
          >
            {formatted}
          </span>
          {hasRating && (
            <span
              className="font-[family-name:var(--font-mono)] font-semibold tabular-nums"
              style={{
                fontSize: 'clamp(0.95rem, 2vw, 1.5rem)',
                color: 'var(--text-faint)',
              }}
            >
              /10
            </span>
          )}
        </div>

        {/* Micro-barre de progression (composite-only scaleX) */}
        <div
          className="mt-3 h-1 w-full overflow-hidden rounded-full"
          style={{ backgroundColor: 'rgba(245, 242, 234, 0.09)' }}
          aria-hidden="true"
        >
          <div
            className="h-full w-full origin-left rounded-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{
              transform: `scaleX(${progressRatio.toFixed(3)})`,
              backgroundColor: styles.color,
            }}
          />
        </div>

        <span
          className="mt-2.5 font-[family-name:var(--font-mono)] text-[0.68rem] font-medium uppercase tracking-[0.14em]"
          style={{ color: 'var(--text-secondary)' }}
        >
          {hasRating
            ? `${styles.label}${source ? ` · ${source}` : ''}`
            : 'En attente de publication'}
        </span>
      </div>
    );
  }

  return (
    <span
      aria-label={ariaLabel}
      className={[
        'inline-flex items-center gap-1 rounded-[var(--radius-xs)] border font-[family-name:var(--font-mono)] font-semibold tabular-nums',
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm',
        isGold ? 'pulse-gold' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        backgroundColor: styles.bg,
        borderColor: styles.border,
        color: styles.color,
        boxShadow: hasRating ? GLOW_BY_TONE[styles.tone] : undefined,
      }}
      title={source ? `Source de la note : ${source}` : undefined}
    >
      <span>{formatted}</span>
      {hasRating && (
        <span className="text-[0.65em]" style={{ color: 'var(--text-faint)' }}>
          /10
        </span>
      )}
    </span>
  );
}
