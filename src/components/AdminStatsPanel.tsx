'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Save, Trash2 } from 'lucide-react';
import type { PlayerMatchStatsRow, SeasonControlStatsRow } from '@/types/database';
import { extractFormerClubSixStats } from '@/lib/stats/former-club';
import { formatDateFr } from '@/lib/stats/rating';
import { RatingBadge } from '@/components/ui/RatingBadge';

interface AdminStatsPanelProps {
  initialControlStats: SeasonControlStatsRow[];
  initialMatches: PlayerMatchStatsRow[];
  onFeedback: (fb: { type: 'ok' | 'err'; text: string } | null) => void;
}

const INPUT_STYLE: React.CSSProperties = {
  backgroundColor: 'var(--theme-bg-alt)',
  borderColor: 'var(--theme-border)',
  color: 'var(--text-primary)',
};

function parseNullableInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}

function parseNullableFloat(raw: string): number | null {
  const trimmed = raw.replace(',', '.').trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) && n >= 0 && n <= 10 ? Math.round(n * 10) / 10 : null;
}

interface StatDraft {
  clubMatches: string;
  matches: string;
  starts: string;
  minutesPlayed: string;
  assists: string;
  goals: string;
  source: string;
  date: string;
}

export function AdminStatsPanel({
  initialControlStats,
  initialMatches,
  onFeedback,
}: AdminStatsPanelProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const [controlStats, setControlStats] = useState<SeasonControlStatsRow[]>(initialControlStats);
  const [drafts, setDrafts] = useState<Record<string, StatDraft>>(() =>
    Object.fromEntries(
      initialControlStats.map((c) => {
        const six = extractFormerClubSixStats(
          c,
          initialMatches.filter((m) => m.team_slug === c.team_slug)
        );
        return [
          c.id,
          {
            clubMatches: six.clubMatches !== null ? String(six.clubMatches) : '',
            matches: six.matches !== null ? String(six.matches) : '',
            starts: six.starts !== null ? String(six.starts) : '',
            minutesPlayed: six.minutesPlayed !== null ? String(six.minutesPlayed) : '',
            assists: six.assists !== null ? String(six.assists) : '',
            goals: six.goals !== null ? String(six.goals) : '',
            source: c.source_name,
            date: c.as_of_date ?? new Date().toISOString().slice(0, 10),
          },
        ];
      })
    )
  );

  const [matches, setMatches] = useState<PlayerMatchStatsRow[]>(initialMatches);

  // Formulaire ajout rapide d'un match Real Madrid (ou sélection)
  const [mTeam, setMTeam] = useState('real-madrid');
  const [mDate, setMDate] = useState(new Date().toISOString().slice(0, 10));
  const [mOpp, setMOpp] = useState('');
  const [mHomeAway, setMHomeAway] = useState<'home' | 'away' | 'neutral'>('home');
  const [mComp, setMComp] = useState('La Liga');
  const [mCompCat, setMCompCat] = useState<
    'league' | 'domestic_cup' | 'european_cup' | 'world_cup' | 'afcon' | 'qualifiers' | 'friendly'
  >('league');
  const [mScore, setMScore] = useState('');
  const [mMin, setMMin] = useState('');
  const [mGoals, setMGoals] = useState('');
  const [mAssists, setMAssists] = useState('');
  const [mRating, setMRating] = useState('');
  const [mSource, setMSource] = useState('Foot Mercato');
  const [mHighlight, setMHighlight] = useState('');

  const handleSaveControl = async (row: SeasonControlStatsRow) => {
    const d = drafts[row.id];
    if (!d) return;
    onFeedback(null);
    setBusy(true);
    try {
      const res = await fetch('/api/admin/stats', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: row.id,
          club_matches: parseNullableInt(d.clubMatches),
          matches: parseNullableInt(d.matches),
          starts: parseNullableInt(d.starts),
          minutes_played: parseNullableInt(d.minutesPlayed),
          assists: parseNullableInt(d.assists),
          goals: parseNullableInt(d.goals),
          source_name: d.source.trim() || 'Foot Mercato',
          as_of_date: d.date || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onFeedback({ type: 'err', text: data.error ?? 'Échec de mise à jour.' });
      } else {
        setControlStats((prev) =>
          prev.map((c) => (c.id === row.id ? (data.controlStat as SeasonControlStatsRow) : c))
        );
        onFeedback({
          type: 'ok',
          text: `Bilan ${row.team_name} enregistré et mis à jour en direct.`,
        });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleAddMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    onFeedback(null);
    setBusy(true);
    try {
      const res = await fetch('/api/admin/stats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team_slug: mTeam,
          match_date: mDate,
          opponent_name: mOpp,
          home_away: mHomeAway,
          competition_name: mComp,
          competition_category: mCompCat,
          score_display: mScore || null,
          minutes_played: parseNullableInt(mMin),
          goals: parseNullableInt(mGoals),
          assists: parseNullableInt(mAssists),
          rating: parseNullableFloat(mRating),
          rating_source: mSource || null,
          stats_source: mSource || 'Saisie vérifiée',
          highlight_note: mHighlight || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onFeedback({ type: 'err', text: data.error ?? 'Impossible d’enregistrer ce match.' });
      } else {
        const saved = data.match as PlayerMatchStatsRow;
        setMatches((prev) => {
          const rest = prev.filter((m) => m.id !== saved.id && m.match_key !== saved.match_key);
          return [saved, ...rest].sort((a, b) => b.match_date.localeCompare(a.match_date));
        });
        setMOpp('');
        setMScore('');
        setMMin('');
        setMGoals('');
        setMAssists('');
        setMRating('');
        setMHighlight('');
        onFeedback({
          type: 'ok',
          text: `Match ${saved.opponent_name} publié en direct !`,
        });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteMatch = async (id: string) => {
    onFeedback(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/stats?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        onFeedback({ type: 'err', text: data.error ?? 'Suppression refusée.' });
      } else {
        setMatches((prev) => prev.filter((m) => m.id !== id));
        onFeedback({ type: 'ok', text: 'Match supprimé.' });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const currentStats = controlStats.filter(
    (c) => c.team_slug === 'real-madrid' || c.team_slug === 'cote-divoire'
  );
  const formerStats = controlStats.filter(
    (c) => c.team_slug === 'rb-leipzig' || c.team_slug === 'leganes'
  );
  const activeClubMatches = matches.filter(
    (m) => m.team_slug === 'real-madrid' || m.team_slug === 'cote-divoire'
  );

  const renderStatCard = (row: SeasonControlStatsRow, isFormer: boolean) => {
    const d = drafts[row.id];
    const isReal = row.team_slug === 'real-madrid';
    return (
      <div
        key={row.id}
        className="surface-card space-y-4 rounded-[var(--radius-lg)] p-5"
        style={{
          borderColor: isReal ? 'var(--theme-gold)' : 'var(--theme-border)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <p
              className="font-[family-name:var(--font-mono)] text-[0.65rem] uppercase tracking-[0.14em]"
              style={{ color: isReal ? 'var(--theme-gold)' : 'var(--text-faint)' }}
            >
              {isFormer ? 'Ancien club · bilan clôturé' : isReal ? 'Club actuel' : 'Sélection'}
            </p>
            <h3 className="font-display text-2xl font-medium">{row.team_name}</h3>
          </div>
          <span className="font-[family-name:var(--font-mono)] text-xs" style={{ color: 'var(--text-muted)' }}>
            {row.period_label}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {[
            { key: 'clubMatches', label: 'Matchs du club' },
            { key: 'matches', label: 'Matchs joués' },
            { key: 'starts', label: 'Titularisations' },
            { key: 'minutesPlayed', label: 'Minutes' },
            { key: 'assists', label: 'Passes décisives' },
            { key: 'goals', label: 'Buts' },
          ].map((field) => (
            <label
              key={field.key}
              className="space-y-1 text-[11px]"
              style={{ color: 'var(--text-muted)' }}
            >
              <span>{field.label}</span>
              <input
                type="number"
                min={0}
                value={d?.[field.key as keyof StatDraft] ?? ''}
                onChange={(e) =>
                  setDrafts((p) => ({
                    ...p,
                    [row.id]: { ...p[row.id], [field.key]: e.target.value },
                  }))
                }
                placeholder="—"
                className="min-h-10 w-full rounded-lg border px-3 text-sm tabular-nums"
                style={INPUT_STYLE}
              />
            </label>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <input
            aria-label={`Source de référence pour ${row.team_name}`}
            placeholder="Source (ex. Foot Mercato)"
            value={d?.source ?? ''}
            onChange={(e) =>
              setDrafts((p) => ({
                ...p,
                [row.id]: { ...p[row.id], source: e.target.value },
              }))
            }
            className="min-h-11 w-full rounded-lg border px-3 text-xs"
            style={INPUT_STYLE}
          />
          <input
            aria-label={`Date d’arrêt des stats pour ${row.team_name}`}
            type="date"
            value={d?.date ?? ''}
            onChange={(e) =>
              setDrafts((p) => ({
                ...p,
                [row.id]: { ...p[row.id], date: e.target.value },
              }))
            }
            className="min-h-11 w-full rounded-lg border px-3 text-xs tabular-nums"
            style={INPUT_STYLE}
          />
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => handleSaveControl(row)}
          className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-full border text-xs font-semibold uppercase tracking-[0.12em] disabled:opacity-50"
          style={{
            backgroundColor: isReal ? 'var(--theme-gold)' : 'transparent',
            borderColor: isReal ? 'var(--theme-gold)' : 'var(--theme-border)',
            color: isReal ? 'var(--ink-950)' : 'var(--text-primary)',
          }}
        >
          <Save className="h-3.5 w-3.5" />
          Enregistrer {row.team_name}
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-10">
      {/* 1. Club actuel & sélection */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">
          Club actuel & sélection
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {currentStats.map((row) => renderStatCard(row, false))}
        </div>
      </section>

      {/* 2. Matchs & notes Real Madrid / Sélection */}
      <section className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleAddMatch}
          className="surface-card space-y-3.5 rounded-[var(--radius-lg)] p-6 lg:col-span-5"
        >
          <h2 className="font-display text-2xl font-semibold">
            Publier un match Real Madrid / CIV
          </h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Mis à jour en direct via Supabase Realtime (sans toucher aux anciens clubs).
          </p>

          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Équipe du match"
              value={mTeam}
              onChange={(e) => setMTeam(e.target.value)}
              className="min-h-11 rounded-lg border px-2 text-sm"
              style={INPUT_STYLE}
            >
              <option value="real-madrid">Real Madrid</option>
              <option value="cote-divoire">Côte d’Ivoire</option>
            </select>
            <input
              aria-label="Date du match"
              type="date"
              required
              value={mDate}
              onChange={(e) => setMDate(e.target.value)}
              className="min-h-11 rounded-lg border px-3 text-sm tabular-nums"
              style={INPUT_STYLE}
            />
          </div>

          <input
            aria-label="Nom de l’adversaire"
            required
            placeholder="Adversaire (ex. Getafe)"
            value={mOpp}
            onChange={(e) => setMOpp(e.target.value)}
            className="min-h-11 w-full rounded-lg border px-3 text-sm"
            style={INPUT_STYLE}
          />

          <div className="grid grid-cols-3 gap-2">
            <select
              aria-label="Lieu du match"
              value={mHomeAway}
              onChange={(e) => setMHomeAway(e.target.value as 'home' | 'away' | 'neutral')}
              className="min-h-11 rounded-lg border px-2 text-xs"
              style={INPUT_STYLE}
            >
              <option value="home">Domicile</option>
              <option value="away">Extérieur</option>
              <option value="neutral">Neutre</option>
            </select>
            <input
              aria-label="Score final"
              placeholder="Score (ex. 2-0)"
              value={mScore}
              onChange={(e) => setMScore(e.target.value)}
              className="min-h-11 rounded-lg border px-3 text-xs tabular-nums"
              style={INPUT_STYLE}
            />
            <select
              aria-label="Compétition"
              value={mCompCat}
              onChange={(e) => {
                const v = e.target.value as typeof mCompCat;
                setMCompCat(v);
                if (v === 'league') setMComp('La Liga');
                if (v === 'european_cup') setMComp('Ligue des champions');
                if (v === 'domestic_cup') setMComp('Copa del Rey');
                if (v === 'afcon') setMComp('CAN');
                if (v === 'world_cup') setMComp('Coupe du monde');
              }}
              className="min-h-10 rounded-lg border px-2 text-xs"
              style={INPUT_STYLE}
            >
              <option value="league">Championnat</option>
              <option value="european_cup">Coupe d’Europe</option>
              <option value="domestic_cup">Coupe nat.</option>
              <option value="afcon">CAN</option>
              <option value="world_cup">Coupe du monde</option>
              <option value="qualifiers">Éliminatoires</option>
              <option value="friendly">Amical</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <input aria-label="Minutes jouées" type="number" min={0} max={150} placeholder="Min" value={mMin} onChange={(e) => setMMin(e.target.value)} className="min-h-11 rounded-lg border px-2 text-sm tabular-nums" style={INPUT_STYLE} />
            <input aria-label="Buts inscrits" type="number" min={0} max={20} placeholder="Buts" value={mGoals} onChange={(e) => setMGoals(e.target.value)} className="min-h-11 rounded-lg border px-2 text-sm tabular-nums" style={INPUT_STYLE} />
            <input aria-label="Passes décisives" type="number" min={0} max={20} placeholder="Passes" value={mAssists} onChange={(e) => setMAssists(e.target.value)} className="min-h-11 rounded-lg border px-2 text-sm tabular-nums" style={INPUT_STYLE} />
            <input aria-label="Note sur 10" placeholder="Note /10" value={mRating} onChange={(e) => setMRating(e.target.value)} className="min-h-11 rounded-lg border px-2 text-sm tabular-nums" style={INPUT_STYLE} />
          </div>

          <input aria-label="Source vérifiée" placeholder="Source vérifiée (ex. Foot Mercato)" value={mSource} onChange={(e) => setMSource(e.target.value)} className="min-h-11 w-full rounded-lg border px-3 text-sm" style={INPUT_STYLE} />
          <input aria-label="Fait marquant optionnel" placeholder="Fait marquant optionnel" value={mHighlight} onChange={(e) => setMHighlight(e.target.value)} className="min-h-11 w-full rounded-lg border px-3 text-sm" style={INPUT_STYLE} />

          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border text-xs font-semibold uppercase tracking-[0.12em] disabled:opacity-50"
            style={{
              backgroundColor: 'var(--theme-gold)',
              borderColor: 'var(--theme-gold)',
              color: 'var(--ink-950)',
            }}
          >
            <Plus className="h-4 w-4" />
            Enregistrer & diffuser en direct
          </button>
        </form>

        <div className="space-y-3 lg:col-span-7">
          <h3 className="font-display text-2xl font-medium">
            Matchs actuels en base ({activeClubMatches.length})
          </h3>
          <ul className="space-y-2.5">
            {activeClubMatches.map((m) => (
              <li key={m.id} className="surface-card flex items-center justify-between gap-3 rounded-[var(--radius-md)] p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-[family-name:var(--font-mono)] text-[0.65rem] uppercase tracking-wider tabular-nums" style={{ color: 'var(--text-faint)' }}>
                    {formatDateFr(m.match_date)} · {m.team_name} · {m.score_display ?? '—'}
                  </p>
                  <p className="truncate text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    {m.home_away === 'away' ? `${m.opponent_name} - ${m.team_name}` : `${m.team_name} - ${m.opponent_name}`}
                  </p>
                  <p className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {m.minutes_played !== null ? `${m.minutes_played}'` : '—'} · {m.goals ?? 0}B · {m.assists ?? 0}PD · {m.stats_source}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <RatingBadge rating={m.rating} size="sm" />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDeleteMatch(m.id)}
                    aria-label={`Supprimer ${m.opponent_name}`}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-opacity hover:opacity-80"
                    style={{ borderColor: 'var(--rating-red-border)', color: 'var(--rating-red)' }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 3. Anciens clubs — isolés (6 métriques de bilan global) */}
      <section className="space-y-4 border-t pt-8" style={{ borderColor: 'var(--theme-border)' }}>
        <div>
          <h2 className="font-display text-2xl font-semibold">
            Anciens clubs — bilans isolés (6 métriques)
          </h2>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            Renseigne ici uniquement le bilan global de tout son passage au club : matchs du club, matchs joués, titularisations, minutes, passes décisives et buts. Ces chiffres restent strictement séparés du Real Madrid.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {formerStats.map((row) => renderStatCard(row, true))}
        </div>
      </section>
    </div>
  );
}
