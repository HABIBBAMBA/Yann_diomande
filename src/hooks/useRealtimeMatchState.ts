'use client';

import { useEffect, useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type {
  FixtureRow,
  PlayerMatchStatsRow,
  SyncStatusRow,
} from '@/types/database';

export type RealtimeConnectionState = 'connecting' | 'connected' | 'offline';

interface RealtimeStateOptions {
  initialMatches: PlayerMatchStatsRow[];
  initialFixtures: FixtureRow[];
  initialLastSyncAt: string | null;
}

/**
 * Souscrit en direct aux tables Supabase Realtime :
 * - `player_match_stats` (nouvelle note / mise à jour des stats)
 * - `fixtures` (passage en direct / score / coup de sifflet final)
 * - `sync_status` (horodatage de la dernière synchronisation réussie)
 *
 * Aucun rechargement de page nécessaire : la nouvelle note déclenche
 * immédiatement la mise à jour locale et l'animation Theatre.js 0 -> note.
 */
export function useRealtimeMatchState({
  initialMatches,
  initialFixtures,
  initialLastSyncAt,
}: RealtimeStateOptions) {
  const [matches, setMatches] = useState<PlayerMatchStatsRow[]>(initialMatches);
  const [fixtures, setFixtures] = useState<FixtureRow[]>(initialFixtures);
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(initialLastSyncAt);
  const [connectionState, setConnectionState] =
    useState<RealtimeConnectionState>('connecting');
  const [lastEventAt, setLastEventAt] = useState<string | null>(null);
  const [ratingVersion, setRatingVersion] = useState<number>(0);

  useEffect(() => {
    let supabase: ReturnType<typeof createSupabaseBrowserClient>;
    try {
      supabase = createSupabaseBrowserClient();
    } catch {
      setConnectionState('offline');
      return;
    }

    const channel = supabase
      .channel('yan-diomande-live-ratings')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'player_match_stats' },
        (payload) => {
          setLastEventAt(new Date().toISOString());

          if (payload.eventType === 'DELETE') {
            const oldRow = payload.old as Partial<PlayerMatchStatsRow>;
            if (oldRow.id) {
              setMatches((prev) => prev.filter((m) => m.id !== oldRow.id));
            }
            return;
          }

          const newRow = payload.new as PlayerMatchStatsRow;
          setMatches((prev) => {
            const idx = prev.findIndex(
              (m) => m.id === newRow.id || m.match_key === newRow.match_key
            );
            const prevRating = idx >= 0 ? prev[idx].rating : null;
            if (
              typeof newRow.rating === 'number' &&
              newRow.rating !== prevRating
            ) {
              setRatingVersion((v) => v + 1);
            }

            const next =
              idx >= 0
                ? prev.map((m, i) => (i === idx ? newRow : m))
                : [newRow, ...prev];
            return next.sort((a, b) => b.match_date.localeCompare(a.match_date));
          });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'fixtures' },
        (payload) => {
          setLastEventAt(new Date().toISOString());
          if (payload.eventType === 'DELETE') {
            const oldRow = payload.old as Partial<FixtureRow>;
            if (oldRow.id) {
              setFixtures((prev) => prev.filter((f) => f.id !== oldRow.id));
            }
            return;
          }
          const newRow = payload.new as FixtureRow;
          setFixtures((prev) => {
            const idx = prev.findIndex(
              (f) => f.id === newRow.id || f.fixture_key === newRow.fixture_key
            );
            const next =
              idx >= 0
                ? prev.map((f, i) => (i === idx ? newRow : f))
                : [...prev, newRow];
            return next.sort((a, b) => a.kickoff_at.localeCompare(b.kickoff_at));
          });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'sync_status' },
        (payload) => {
          const row = payload.new as SyncStatusRow;
          if (row?.last_success_at) {
            setLastSyncAt(row.last_success_at);
            setLastEventAt(new Date().toISOString());
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setConnectionState('connected');
        } else if (
          status === 'CHANNEL_ERROR' ||
          status === 'TIMED_OUT' ||
          status === 'CLOSED'
        ) {
          setConnectionState('offline');
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  return {
    matches,
    fixtures,
    lastSyncAt,
    connectionState,
    lastEventAt,
    ratingVersion,
  };
}
