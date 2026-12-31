import { CalendarX2 } from 'lucide-react';
import { getKitBySlug } from '@/config/kits.config';
import type { FixtureRow, PlayerMatchStatsRow } from '@/types/database';
import {
  COMPETITION_LABELS,
  formatDateFr,
  formatFixtureKickoffFr,
  formatFixtureMatchup,
  getRatingStyles,
} from '@/lib/stats/rating';
import { RatingBadge } from './RatingBadge';

interface MatchTableProps {
  matches: PlayerMatchStatsRow[];
  emptyMessage?: string;
  nextFixture?: FixtureRow | null;
}

function buildCompactStatChips(m: PlayerMatchStatsRow): string[] {
  const chips: string[] = [];
  if (typeof m.minutes_played === 'number') chips.push(`${m.minutes_played}'`);
  if (typeof m.goals === 'number' && m.goals > 0) {
    chips.push(`${m.goals} ${m.goals > 1 ? 'buts' : 'but'}`);
  }
  if (typeof m.assists === 'number' && m.assists > 0) {
    chips.push(`${m.assists} PD`);
  }
  return chips;
}

export function MatchTable({
  matches,
  emptyMessage = 'Aucun match',
  nextFixture,
}: MatchTableProps) {
  if (matches.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center rounded-xl border px-6 py-12 text-center"
        style={{
          backgroundColor: 'var(--surface-raised)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <CalendarX2
          className="mb-3 h-7 w-7"
          strokeWidth={1.5}
          style={{ color: 'var(--text-muted)' }}
        />
        <p
          className="text-base font-semibold"
          style={{ color: 'var(--text-primary)' }}
        >
          {emptyMessage}
        </p>
        {nextFixture ? (
          <p
            className="mt-2 text-sm tabular-nums"
            style={{ color: 'var(--text-secondary)' }}
          >
            Prochain rendez-vous :{' '}
            <strong style={{ color: 'var(--text-primary)' }}>
              {formatFixtureMatchup(nextFixture)}
            </strong>{' '}
            · {formatFixtureKickoffFr(nextFixture.kickoff_at, nextFixture.raw_payload)} ({nextFixture.competition_name})
          </p>
        ) : (
          <p
            className="mt-2 text-sm"
            style={{ color: 'var(--text-muted)' }}
          >
            Prochain rendez-vous à confirmer
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className="overflow-hidden rounded-xl border"
      style={{
        backgroundColor: 'var(--surface-raised)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Vue tableau bureau */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-start text-sm">
          <thead>
            <tr
              className="border-b font-[family-name:var(--font-mono)] text-[0.68rem] font-medium uppercase tracking-[0.14em]"
              style={{
                backgroundColor: 'var(--surface-base)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-faint)',
              }}
            >
              <th className="px-4 py-3 text-start">Date</th>
              <th className="px-4 py-3 text-start">Match</th>
              <th className="px-4 py-3 text-start">Compét.</th>
              <th className="px-3 py-3 text-end">Score</th>
              <th className="px-3 py-3 text-end">Min</th>
              <th className="px-3 py-3 text-end">Buts</th>
              <th className="px-3 py-3 text-end">Passes</th>
              <th className="px-3 py-3 text-end">Tirs</th>
              <th className="px-3 py-3 text-end">Clés</th>
              <th className="px-3 py-3 text-end">Dribbles</th>
              <th className="px-3 py-3 text-end">Duels</th>
              <th className="px-3 py-3 text-end">Cartons</th>
              <th className="px-4 py-3 text-end">Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
            {matches.map((m) => {
              const kit = getKitBySlug(m.team_slug);
              const tone = getRatingStyles(m.rating);
              return (
                <tr
                  key={m.id}
                  className="h-14 transition-colors hover:bg-[var(--theme-chip-bg)]"
                  style={
                    typeof m.rating === 'number'
                      ? { boxShadow: `inset 3px 0 0 ${tone.color}` }
                      : undefined
                  }
                >
                  <td
                    className="whitespace-nowrap px-4 py-3 text-xs"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {formatDateFr(m.match_date)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      {kit.logoUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={kit.logoUrl}
                          alt=""
                          aria-hidden="true"
                          className="h-5 w-5 shrink-0 object-contain"
                        />
                      )}
                      <span
                        className="font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {formatFixtureMatchup(m)}
                      </span>
                    </div>
                  </td>
                <td
                  className="px-4 py-3 text-xs"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {COMPETITION_LABELS[m.competition_category]}
                </td>
                <td
                  className="whitespace-nowrap px-3 py-3 text-end font-[family-name:var(--font-mono)] font-medium"
                  style={{ color: m.score_display ? 'var(--text-primary)' : 'var(--text-faint)' }}
                >
                  {m.score_display ?? '—'}
                </td>
                <td
                  className="whitespace-nowrap px-3 py-3 text-end"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {typeof m.minutes_played === 'number'
                    ? `${m.minutes_played}'`
                    : '—'}
                </td>
                <td
                  className="whitespace-nowrap px-3 py-3 text-end font-semibold"
                  style={{
                    color:
                      typeof m.goals === 'number' && m.goals > 0
                        ? 'var(--text-primary)'
                        : 'var(--text-muted)',
                  }}
                >
                  {typeof m.goals === 'number' ? m.goals : '—'}
                </td>
                <td
                  className="whitespace-nowrap px-3 py-3 text-end"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {typeof m.assists === 'number' ? m.assists : '—'}
                </td>
                <td
                  className="whitespace-nowrap px-3 py-3 text-end"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {typeof m.shots_on_target === 'number' ? m.shots_on_target : '—'}
                </td>
                <td
                  className="whitespace-nowrap px-3 py-3 text-end"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {typeof m.key_passes === 'number' ? m.key_passes : '—'}
                </td>
                <td
                  className="whitespace-nowrap px-3 py-3 text-end"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {typeof m.dribbles_success === 'number' ? m.dribbles_success : '—'}
                </td>
                <td
                  className="whitespace-nowrap px-3 py-3 text-end"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {typeof m.duels_won === 'number' ? m.duels_won : '—'}
                </td>
                <td
                  className="whitespace-nowrap px-3 py-3 text-end text-xs"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {typeof m.yellow_cards === 'number' ||
                  typeof m.red_cards === 'number'
                    ? `${m.yellow_cards ?? 0}J / ${m.red_cards ?? 0}R`
                    : '—'}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-end">
                  {typeof m.rating === 'number' ? (
                    <RatingBadge
                      rating={m.rating}
                      source={m.rating_source}
                      size="sm"
                    />
                  ) : (
                    <span className="text-xs" style={{ color: 'var(--text-faint)' }}>
                      —
                    </span>
                  )}
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Vue liste épurée mobile (2 lignes max, zéro répétition « En attente ») */}
      <ul className="divide-y divide-[var(--border-subtle)] md:hidden">
        {matches.map((m) => {
          const chips = buildCompactStatChips(m);
          const kit = getKitBySlug(m.team_slug);
          const tone = getRatingStyles(m.rating);
          return (
            <li
              key={m.id}
              className="px-4 py-3.5"
              style={
                typeof m.rating === 'number'
                  ? { boxShadow: `inset 3px 0 0 ${tone.color}` }
                  : undefined
              }
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  {kit.logoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={kit.logoUrl}
                      alt=""
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 object-contain"
                    />
                  )}
                  <p
                    className="min-w-0 truncate text-[0.92rem] font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {formatFixtureMatchup(m)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {m.score_display && (
                    <span
                      className="rounded-md px-2 py-0.5 font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums"
                      style={{
                        backgroundColor: 'var(--theme-chip-bg)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {m.score_display}
                    </span>
                  )}
                  {typeof m.rating === 'number' && (
                    <RatingBadge rating={m.rating} source={m.rating_source} size="sm" />
                  )}
                </div>
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-3 text-xs tabular-nums">
                <span style={{ color: 'var(--text-muted)' }}>
                  {formatDateFr(m.match_date)} · {COMPETITION_LABELS[m.competition_category]}
                </span>
                {chips.length > 0 && (
                  <span
                    className="shrink-0 font-[family-name:var(--font-mono)] font-medium"
                    style={{ color: 'var(--theme-gold)' }}
                  >
                    {chips.join(' · ')}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div
        className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t px-4 py-3 text-[0.72rem]"
        style={{
          backgroundColor: 'var(--surface-base)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-muted)',
        }}
      >
        <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
          Notes :
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--rating-red)' }} />
          Difficile (&lt;6)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--rating-orange)' }} />
          Moyen (6–6,9)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--rating-green)' }} />
          Bon (7–7,9)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--rating-gold)' }} />
          Très fort (8+)
        </span>
      </div>
    </div>
  );
}
