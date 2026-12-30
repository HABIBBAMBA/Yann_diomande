'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { formatDateTimeFr } from '@/lib/stats/rating';
import type {
  HonorTrophyRow,
  PartnershipRow,
  PlayerMatchStatsRow,
  SeasonControlStatsRow,
  SyncStatusRow,
} from '@/types/database';
import { AdminStatsPanel } from './AdminStatsPanel';

export interface SyncReadiness {
  apiFootballKey: boolean;
  playerIdConfigured: boolean;
  gnewsKey: boolean;
  serpapiKey: boolean;
  cronSecret: boolean;
  configuredTeams: number;
  totalTeams: number;
}

interface AdminConsoleProps {
  isAuthenticated: boolean;
  isAdmin: boolean;
  userEmail: string | null;
  initialHonors: HonorTrophyRow[];
  initialPartnerships: PartnershipRow[];
  initialControlStats?: SeasonControlStatsRow[];
  initialMatches?: PlayerMatchStatsRow[];
  initialSyncJobs?: SyncStatusRow[];
  syncReadiness?: SyncReadiness;
}

export function AdminConsole({
  isAuthenticated,
  isAdmin,
  userEmail,
  initialHonors,
  initialPartnerships,
  initialControlStats = [],
  initialMatches = [],
  initialSyncJobs = [],
  syncReadiness,
}: AdminConsoleProps) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [authError, setAuthError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [tab, setTab] = useState<'stats' | 'sync' | 'honors' | 'partnerships'>('stats');
  const [honors, setHonors] = useState<HonorTrophyRow[]>(initialHonors);
  const [partnerships, setPartnerships] = useState<PartnershipRow[]>(initialPartnerships);
  const [syncJobs, setSyncJobs] = useState<SyncStatusRow[]>(initialSyncJobs);
  const [lastReport, setLastReport] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleRunSync = async (mode: 'auto' | 'all' | 'news' | 'fixtures' | 'serpapi_fixtures') => {
    setFeedback(null);
    setLastReport(null);
    setBusy(true);
    try {
      const res = await fetch('/api/admin/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error ?? 'Échec de la synchronisation.' });
      } else {
        if (Array.isArray(data.jobs)) setSyncJobs(data.jobs as SyncStatusRow[]);
        const calls = data.report?.callsMade ?? 0;
        const results = (data.report?.results ?? []) as Array<{
          job: string;
          status: string;
          recordsUpserted: number;
          reason?: string;
          error?: string;
        }>;
        const summary = results
          .map(
            (r) =>
              `${r.job}: ${r.status}${r.recordsUpserted > 0 ? ` (+${r.recordsUpserted})` : ''}${r.reason ? ` — ${r.reason}` : ''}${r.error ? ` — ${r.error}` : ''}`
          )
          .join('\n');
        setLastReport(summary || 'Aucun job exécuté.');
        setFeedback({
          type: 'ok',
          text: `Synchronisation « ${mode} » terminée (${calls} appel(s) API effectué(s)).`,
        });
        router.refresh();
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erreur réseau.',
      });
    } finally {
      setBusy(false);
    }
  };

  // Formulaire ajout distinction/trophée
  const [hTitle, setHTitle] = useState('');
  const [hCategory, setHCategory] = useState<'individual' | 'collective'>('individual');
  const [hScope, setHScope] = useState<'club' | 'national' | 'other'>('club');
  const [hTeamName, setHTeamName] = useState('');
  const [hDate, setHDate] = useState('');
  const [hSource, setHSource] = useState('Wikipédia');

  // Formulaire ajout partenaire
  const [pName, setPName] = useState('');
  const [pCategory, setPCategory] = useState('Partenaire');
  const [pStartedAt, setPStartedAt] = useState('');
  const [pUrl, setPUrl] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (failedAttempts >= 5) {
      setAuthError('Trop de tentatives. Veuillez patienter quelques instants avant de réessayer.');
      return;
    }
    setBusy(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setFailedAttempts((n) => n + 1);
        setAuthError('Identifiants invalides. Vérifiez votre saisie et réessayez.');
      } else {
        setFailedAttempts(0);
        router.refresh();
      }
    } catch {
      setFailedAttempts((n) => n + 1);
      setAuthError('Connexion impossible pour le moment. Réessayez dans un instant.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setBusy(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleCreateHonor = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch('/api/admin/honors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: hTitle,
          category: hCategory,
          scope: hScope,
          team_name: hTeamName || null,
          season_or_date: hDate,
          source_name: hSource,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error ?? 'Échec de création.' });
      } else {
        setHonors((prev) => [...prev, data.item as HonorTrophyRow]);
        setHTitle('');
        setHTeamName('');
        setHDate('');
        setFeedback({ type: 'ok', text: 'Distinction ajoutée en base Supabase.' });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteHonor = async (id: string) => {
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/honors?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error ?? 'Suppression refusée.' });
      } else {
        setHonors((prev) => prev.filter((h) => h.id !== id));
        setFeedback({ type: 'ok', text: 'Élément supprimé.' });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCreatePartnership = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch('/api/admin/partnerships', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: pName,
          category: pCategory || null,
          started_at: pStartedAt || null,
          url: pUrl || null,
          is_active: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error ?? 'Échec de création.' });
      } else {
        setPartnerships((prev) => [...prev, data.item as PartnershipRow]);
        setPName('');
        setPStartedAt('');
        setPUrl('');
        setFeedback({ type: 'ok', text: 'Partenaire ajouté en base Supabase.' });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePartnership = async (id: string) => {
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/partnerships?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error ?? 'Suppression refusée.' });
      } else {
        setPartnerships((prev) => prev.filter((p) => p.id !== id));
        setFeedback({ type: 'ok', text: 'Partenaire supprimé.' });
      }
    } finally {
      setBusy(false);
    }
  };

  // 1. Non connecté -> écran d'accès privé sobre (aucune info technique ni nom de table exposé)
  if (!isAuthenticated) {
    return (
      <div className="mx-auto w-full max-w-md space-y-6">
        <div
          className="relative overflow-hidden rounded-[var(--radius-xl)] border p-7 sm:p-9"
          style={{
            background:
              'linear-gradient(180deg, rgba(20, 22, 30, 0.9) 0%, rgba(10, 11, 16, 0.94) 100%)',
            borderColor: 'rgba(224, 184, 101, 0.24)',
            boxShadow:
              '0 28px 80px -28px rgba(0, 0, 0, 0.8), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 left-1/2 h-44 w-72 -translate-x-1/2 rounded-full"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(224, 184, 101, 0.16) 0%, transparent 72%)',
            }}
          />

          <div className="relative z-10 space-y-2 text-center">
            <div
              className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border"
              style={{
                backgroundColor: 'rgba(224, 184, 101, 0.1)',
                borderColor: 'rgba(224, 184, 101, 0.34)',
                color: 'var(--theme-gold)',
              }}
            >
              <Lock className="h-5 w-5" strokeWidth={1.75} />
            </div>

            <p
              className="pt-2 font-[family-name:var(--font-mono)] text-[0.65rem] font-medium uppercase tracking-[0.2em]"
              style={{ color: 'var(--theme-gold)' }}
            >
              Espace privé
            </p>
            <h1 className="font-display text-3xl font-medium sm:text-4xl" style={{ color: 'var(--text-primary)' }}>
              Connexion
            </h1>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Accès réservé à la gestion du site.
            </p>
          </div>

          <form onSubmit={handleLogin} className="relative z-10 mt-7 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-email"
                className="block font-[family-name:var(--font-mono)] text-[0.66rem] font-medium uppercase tracking-[0.14em]"
                style={{ color: 'var(--text-secondary)' }}
              >
                Adresse e-mail
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                spellCheck={false}
                placeholder="nom@exemple.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-12 w-full rounded-xl border px-4 text-sm outline-none transition-[border-color,background-color] duration-200 focus:border-[var(--theme-gold)]"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.04)',
                  borderColor: 'rgba(255, 255, 255, 0.12)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="block font-[family-name:var(--font-mono)] text-[0.66rem] font-medium uppercase tracking-[0.14em]"
                style={{ color: 'var(--text-secondary)' }}
              >
                Mot de passe
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-12 w-full rounded-xl border pl-4 pr-12 text-sm outline-none transition-[border-color,background-color] duration-200 focus:border-[var(--theme-gold)]"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.04)',
                    borderColor: 'rgba(255, 255, 255, 0.12)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg transition-colors hover:bg-white/[0.06]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {authError && (
              <p
                role="alert"
                className="rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed"
                style={{
                  backgroundColor: 'var(--rating-red-bg)',
                  borderColor: 'var(--rating-red-border)',
                  color: 'var(--rating-red)',
                }}
              >
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="press-scale mt-2 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full text-xs font-semibold uppercase tracking-[0.16em] transition-opacity hover:opacity-90 disabled:opacity-50"
              style={{
                background: 'linear-gradient(135deg, #F5DC93 0%, #E0B865 65%, #C49334 100%)',
                color: '#0A0B10',
              }}
            >
              <span>{busy ? 'Vérification…' : 'Se connecter'}</span>
            </button>

            <p
              className="flex items-center justify-center gap-1.5 pt-2 text-[0.7rem]"
              style={{ color: 'var(--text-faint)' }}
            >
              <ShieldCheck className="h-3.5 w-3.5" style={{ color: 'var(--theme-gold)' }} />
              <span>Session chiffrée</span>
            </p>
          </form>
        </div>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium transition-opacity hover:opacity-80"
            style={{ color: 'var(--text-muted)' }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Retour à l’accueil</span>
          </Link>
        </div>
      </div>
    );
  }

  // 2. Connecté mais non autorisé (message générique sans nom de table ni fuite d'email)
  if (!isAdmin) {
    return (
      <div className="surface-card mx-auto max-w-md rounded-[var(--radius-xl)] p-8 text-center">
        <div
          className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border"
          style={{
            backgroundColor: 'var(--rating-red-bg)',
            borderColor: 'var(--rating-red-border)',
            color: 'var(--rating-red)',
          }}
        >
          <Lock className="h-5 w-5" />
        </div>
        <h1 className="font-display text-3xl font-medium">Accès refusé</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Ce compte n’est pas autorisé à accéder à cet espace.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border px-5 text-xs font-semibold uppercase tracking-[0.12em]"
            style={{ borderColor: 'var(--theme-border)', color: 'var(--text-primary)' }}
          >
            <LogOut className="h-4 w-4" />
            Se déconnecter
          </button>
          <Link
            href="/"
            className="inline-flex min-h-10 items-center rounded-full px-4 text-xs font-medium"
            style={{ color: 'var(--text-muted)' }}
          >
            Accueil
          </Link>
        </div>
      </div>
    );
  }

  // 3. Console CRUD complète protégée par RLS
  return (
    <div className="space-y-6">
      <div className="surface-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('stats')}
            className="min-h-10 rounded-full border px-4 text-sm font-medium theme-transition"
            style={{
              backgroundColor: tab === 'stats' ? 'var(--theme-accent)' : 'transparent',
              borderColor: tab === 'stats' ? 'var(--theme-accent)' : 'var(--theme-border)',
              color: tab === 'stats' ? 'var(--theme-on-accent)' : 'var(--text-secondary)',
            }}
          >
            Stats & Real Madrid
          </button>
          <button
            type="button"
            onClick={() => setTab('sync')}
            className="min-h-10 rounded-full border px-4 text-sm font-medium theme-transition"
            style={{
              backgroundColor: tab === 'sync' ? 'var(--theme-accent)' : 'transparent',
              borderColor: tab === 'sync' ? 'var(--theme-accent)' : 'var(--theme-border)',
              color: tab === 'sync' ? 'var(--theme-on-accent)' : 'var(--text-secondary)',
            }}
          >
            Synchronisation auto
          </button>
          <button
            type="button"
            onClick={() => setTab('honors')}
            className="min-h-10 rounded-full border px-4 text-sm font-medium theme-transition"
            style={{
              backgroundColor: tab === 'honors' ? 'var(--theme-accent)' : 'transparent',
              borderColor: tab === 'honors' ? 'var(--theme-accent)' : 'var(--theme-border)',
              color: tab === 'honors' ? 'var(--theme-on-accent)' : 'var(--text-secondary)',
            }}
          >
            Distinctions & Trophées ({honors.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('partnerships')}
            className="min-h-10 rounded-full border px-4 text-sm font-medium theme-transition"
            style={{
              backgroundColor: tab === 'partnerships' ? 'var(--theme-accent)' : 'transparent',
              borderColor: tab === 'partnerships' ? 'var(--theme-accent)' : 'var(--theme-border)',
              color: tab === 'partnerships' ? 'var(--theme-on-accent)' : 'var(--text-secondary)',
            }}
          >
            Partenariats ({partnerships.length})
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {userEmail}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium hover:opacity-85"
            style={{ borderColor: 'var(--theme-border)', color: 'var(--text-primary)' }}
          >
            <LogOut className="h-3.5 w-3.5" />
            Déconnexion
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-xl border px-4 py-3 text-sm"
          style={{
            backgroundColor: feedback.type === 'ok' ? 'var(--rating-green-bg)' : 'var(--rating-red-bg)',
            borderColor: feedback.type === 'ok' ? 'var(--rating-green-border)' : 'var(--rating-red-border)',
            color: feedback.type === 'ok' ? 'var(--rating-green)' : 'var(--rating-red)',
          }}
        >
          {feedback.text}
        </div>
      )}

      {tab === 'stats' ? (
        <AdminStatsPanel
          initialControlStats={initialControlStats}
          initialMatches={initialMatches}
          onFeedback={setFeedback}
        />
      ) : tab === 'sync' ? (
        <div className="space-y-6">
          {/* État des clés (booléens uniquement — aucun secret exposé) */}
          <div className="surface-card space-y-5 rounded-[var(--radius-lg)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold">
                  Diagnostic de synchronisation automatique
                </h2>
                <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  Seuls des statuts booléens sont affichés ici — aucune clé API n’est jamais envoyée au navigateur.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleRunSync('serpapi_fixtures')}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full border px-5 text-xs font-semibold uppercase tracking-[0.12em] disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--theme-accent)',
                    borderColor: 'var(--theme-accent)',
                    color: 'var(--theme-on-accent)',
                  }}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
                  Matchs (SerpApi)
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleRunSync('auto')}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full border px-5 text-xs font-semibold uppercase tracking-[0.12em] disabled:opacity-50"
                  style={{
                    borderColor: 'var(--theme-border)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Lancer sync auto
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleRunSync('all')}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full border px-5 text-xs font-semibold uppercase tracking-[0.12em] disabled:opacity-50"
                  style={{
                    borderColor: 'var(--theme-border)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Sync complète
                </button>
              </div>
            </div>

            {syncReadiness && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                {[
                  { label: 'SerpApi Key', ok: syncReadiness.serpapiKey },
                  { label: 'API-Football Key', ok: syncReadiness.apiFootballKey },
                  { label: 'Player ID API', ok: syncReadiness.playerIdConfigured },
                  {
                    label: `Équipes liées (${syncReadiness.configuredTeams}/${syncReadiness.totalTeams})`,
                    ok: syncReadiness.configuredTeams > 0,
                  },
                  { label: 'GNews API Key', ok: syncReadiness.gnewsKey },
                  { label: 'Cron Secret', ok: syncReadiness.cronSecret },
                ].map((item) => {
                  const Icon = item.ok ? CheckCircle2 : AlertCircle;
                  return (
                    <div
                      key={item.label}
                      className="rounded-[var(--radius-md)] border p-3.5"
                      style={{
                        backgroundColor: item.ok ? 'var(--rating-green-bg)' : 'var(--rating-orange-bg)',
                        borderColor: item.ok ? 'var(--rating-green-border)' : 'var(--rating-orange-border)',
                      }}
                    >
                      <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: item.ok ? 'var(--rating-green)' : 'var(--rating-orange)' }}>
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.ok ? 'Configuré' : 'À renseigner'}</span>
                      </div>
                      <p className="mt-1 text-xs" style={{ color: 'var(--text-primary)' }}>
                        {item.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {lastReport && (
              <pre
                className="overflow-x-auto rounded-[var(--radius-md)] border p-4 font-[family-name:var(--font-mono)] text-xs leading-relaxed"
                style={{
                  backgroundColor: 'var(--theme-bg-alt)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--text-secondary)',
                }}
              >
                {lastReport}
              </pre>
            )}
          </div>

          {/* Tableau sync_status */}
          <div className="surface-card overflow-hidden rounded-[var(--radius-lg)]">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr
                    className="border-b font-[family-name:var(--font-mono)] text-[0.68rem] uppercase tracking-[0.14em]"
                    style={{
                      backgroundColor: 'var(--surface-base)',
                      borderColor: 'var(--theme-border)',
                      color: 'var(--text-faint)',
                    }}
                  >
                    <th className="px-4 py-3 text-start">Tâche</th>
                    <th className="px-4 py-3 text-start">Statut</th>
                    <th className="px-4 py-3 text-start">Dernière réussite</th>
                    <th className="px-4 py-3 text-end">Lignes</th>
                    <th className="px-4 py-3 text-start">Détail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] tabular-nums">
                  {syncJobs.map((job) => (
                    <tr key={job.job_name}>
                      <td className="px-4 py-3 font-[family-name:var(--font-mono)] text-xs" style={{ color: 'var(--text-primary)' }}>
                        {job.job_name}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span
                          className="rounded-full border px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-[0.65rem] uppercase"
                          style={{
                            borderColor:
                              job.status === 'ok'
                                ? 'var(--rating-green-border)'
                                : job.status === 'error'
                                  ? 'var(--rating-red-border)'
                                  : 'var(--theme-border)',
                            color:
                              job.status === 'ok'
                                ? 'var(--rating-green)'
                                : job.status === 'error'
                                  ? 'var(--rating-red)'
                                  : 'var(--text-muted)',
                          }}
                        >
                          {job.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {job.last_success_at ? formatDateTimeFr(job.last_success_at) : '—'}
                      </td>
                      <td className="px-4 py-3 text-end font-[family-name:var(--font-mono)] text-xs">
                        {job.records_upserted ?? 0}
                      </td>
                      <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                        {job.last_error ?? (job.status === 'idle' ? 'En attente de la 1re synchro' : '—')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : tab === 'honors' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleCreateHonor} className="surface-card space-y-4 rounded-2xl p-6 lg:col-span-4">
            <h2 className="font-display text-2xl font-semibold">Ajouter un titre</h2>
            <input aria-label="Intitulé du titre ou de la distinction" required placeholder="Intitulé (ex. Joueur du mois)" value={hTitle} onChange={(e) => setHTitle(e.target.value)} className="min-h-11 w-full rounded-lg border px-3 text-sm" style={{ backgroundColor: 'var(--theme-bg-alt)', borderColor: 'var(--theme-border)', color: 'var(--text-primary)' }} />
            <div className="grid grid-cols-2 gap-2">
              <select aria-label="Catégorie du titre" value={hCategory} onChange={(e) => setHCategory(e.target.value as 'individual' | 'collective')} className="min-h-11 rounded-lg border px-2 text-sm" style={{ backgroundColor: 'var(--theme-bg-alt)', borderColor: 'var(--theme-border)', color: 'var(--text-primary)' }}>
                <option value="individual">Individuel</option>
                <option value="collective">Collectif</option>
              </select>
              <select aria-label="Portée du titre" value={hScope} onChange={(e) => setHScope(e.target.value as 'club' | 'national' | 'other')} className="min-h-11 rounded-lg border px-2 text-sm" style={{ backgroundColor: 'var(--theme-bg-alt)', borderColor: 'var(--theme-border)', color: 'var(--text-primary)' }}>
                <option value="club">Club</option>
                <option value="national">Sélection</option>
                <option value="other">Autre</option>
              </select>
            </div>
            <input aria-label="Équipe concernée" placeholder="Équipe (ex. Real Madrid)" value={hTeamName} onChange={(e) => setHTeamName(e.target.value)} className="min-h-11 w-full rounded-lg border px-3 text-sm" style={{ backgroundColor: 'var(--theme-bg-alt)', borderColor: 'var(--theme-border)', color: 'var(--text-primary)' }} />
            <input aria-label="Saison ou date" required placeholder="Saison ou date (ex. Janvier 2027)" value={hDate} onChange={(e) => setHDate(e.target.value)} className="min-h-11 w-full rounded-lg border px-3 text-sm" style={{ backgroundColor: 'var(--theme-bg-alt)', borderColor: 'var(--theme-border)', color: 'var(--text-primary)' }} />
            <input aria-label="Source de vérification" required placeholder="Source (ex. Wikipédia)" value={hSource} onChange={(e) => setHSource(e.target.value)} className="min-h-11 w-full rounded-lg border px-3 text-sm" style={{ backgroundColor: 'var(--theme-bg-alt)', borderColor: 'var(--theme-border)', color: 'var(--text-primary)' }} />
            <button type="submit" disabled={busy} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border text-xs font-semibold uppercase tracking-[0.12em]" style={{ backgroundColor: 'var(--theme-accent)', borderColor: 'var(--theme-accent)', color: 'var(--theme-on-accent)' }}>
              <Plus className="h-4 w-4" />
              Ajouter
            </button>
          </form>

          <ul className="space-y-3 lg:col-span-8">
            {honors.map((h) => (
              <li key={h.id} className="surface-card flex items-start justify-between gap-4 rounded-2xl p-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--theme-accent)' }}>
                    {h.category === 'collective' ? 'Collectif' : 'Individuel'} · {h.season_or_date}
                  </p>
                  <p className="font-medium">{h.title}</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {h.team_name ? `${h.team_name} · ` : ''}Source : {h.source_name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteHonor(h.id)}
                  aria-label={`Supprimer ${h.title}`}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors hover:opacity-80"
                  style={{ borderColor: 'var(--rating-red-border)', color: 'var(--rating-red)' }}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleCreatePartnership} className="surface-card space-y-4 rounded-2xl p-6 lg:col-span-4">
            <h2 className="font-display text-2xl font-semibold">Ajouter un partenaire</h2>
            <input aria-label="Nom du partenaire" required placeholder="Nom (ex. New Balance)" value={pName} onChange={(e) => setPName(e.target.value)} className="min-h-11 w-full rounded-lg border px-3 text-sm" style={{ backgroundColor: 'var(--theme-bg-alt)', borderColor: 'var(--theme-border)', color: 'var(--text-primary)' }} />
            <input aria-label="Catégorie du partenaire" placeholder="Catégorie (ex. Équipementier)" value={pCategory} onChange={(e) => setPCategory(e.target.value)} className="min-h-11 w-full rounded-lg border px-3 text-sm" style={{ backgroundColor: 'var(--theme-bg-alt)', borderColor: 'var(--theme-border)', color: 'var(--text-primary)' }} />
            <input aria-label="Date de début du partenariat" type="date" value={pStartedAt} onChange={(e) => setPStartedAt(e.target.value)} className="min-h-11 w-full rounded-lg border px-3 text-sm" style={{ backgroundColor: 'var(--theme-bg-alt)', borderColor: 'var(--theme-border)', color: 'var(--text-primary)' }} />
            <input aria-label="Site officiel du partenaire" type="url" placeholder="https://..." value={pUrl} onChange={(e) => setPUrl(e.target.value)} className="min-h-11 w-full rounded-lg border px-3 text-sm" style={{ backgroundColor: 'var(--theme-bg-alt)', borderColor: 'var(--theme-border)', color: 'var(--text-primary)' }} />
            <button type="submit" disabled={busy} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border text-xs font-semibold uppercase tracking-[0.12em]" style={{ backgroundColor: 'var(--theme-accent)', borderColor: 'var(--theme-accent)', color: 'var(--theme-on-accent)' }}>
              <Plus className="h-4 w-4" />
              Ajouter
            </button>
          </form>

          <ul className="space-y-3 lg:col-span-8">
            {partnerships.map((p) => (
              <li key={p.id} className="surface-card flex items-start justify-between gap-4 rounded-2xl p-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--theme-accent)' }}>
                    {p.category ?? 'Partenaire'}
                  </p>
                  <p className="font-medium">{p.name}</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Depuis : {p.started_at ?? 'En attente'} · Lien : {p.url ?? 'En attente'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeletePartnership(p.id)}
                  aria-label={`Supprimer ${p.name}`}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors hover:opacity-80"
                  style={{ borderColor: 'var(--rating-red-border)', color: 'var(--rating-red)' }}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
