import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CircleDot,
  Clock,
  History,
  Send,
  Users,
  UserCheck,
} from 'lucide-react';
import { getKitBySlug } from '@/config/kits.config';
import type { PlayerMatchStatsRow, SeasonControlStatsRow } from '@/types/database';
import { extractFormerClubSixStats } from '@/lib/stats/former-club';
import { formatDateFr } from '@/lib/stats/rating';
import { LazyKitHeroScene } from './three/LazyScenes';
import { SectionHeader } from './ui/SectionHeader';
import { Button } from './ui/Button';

interface FormerClubSummaryViewProps {
  teamSlug: string;
  controlStat: SeasonControlStatsRow | null;
  teamMatches: PlayerMatchStatsRow[];
  currentClubSlug: string;
}

/**
 * Vue dédiée et strictement isolée pour les ANCIENS CLUBS (Leganés, RB Leipzig).
 * Affiche exclusivement les 6 métriques globales de tout le passage au club :
 * - Matchs du club
 * - Matchs joués par le joueur
 * - Titularisations
 * - Minutes de jeu
 * - Passes décisives
 * - Buts
 */
export function FormerClubSummaryView({
  teamSlug,
  controlStat,
  teamMatches,
  currentClubSlug,
}: FormerClubSummaryViewProps) {
  const kit = getKitBySlug(teamSlug);
  const currentClubKit = getKitBySlug(currentClubSlug);
  const six = extractFormerClubSixStats(controlStat, teamMatches);

  const cards = [
    {
      number: '01',
      label: 'Matchs du club',
      sublabel: 'Matchs joués par l’équipe',
      value: six.clubMatches,
      suffix: '',
      icon: Calendar,
    },
    {
      number: '02',
      label: 'Matchs joués',
      sublabel: 'Fois où il est entré',
      value: six.matches,
      suffix: '',
      icon: Users,
    },
    {
      number: '03',
      label: 'Titulaire',
      sublabel: 'Débute dans le 11',
      value: six.starts,
      suffix: '',
      icon: UserCheck,
    },
    {
      number: '04',
      label: 'Minutes',
      sublabel: 'Temps sur le terrain',
      value: six.minutesPlayed,
      suffix: "'",
      icon: Clock,
    },
    {
      number: '05',
      label: 'Passes déc.',
      sublabel: 'Passes avant un but',
      value: six.assists,
      suffix: '',
      icon: Send,
    },
    {
      number: '06',
      label: 'Buts',
      sublabel: 'Buts marqués au club',
      value: six.goals,
      suffix: '',
      accent: true,
      icon: CircleDot,
    },
  ];

  const hasMissing = cards.some((c) => c.value === null);

  return (
    <div className="space-y-12">
      {/* Barre de navigation isolée */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5" style={{ borderColor: 'var(--theme-border)' }}>
        <div className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-[family-name:var(--font-mono)] text-[0.68rem] uppercase tracking-[0.14em]" style={{ borderColor: 'var(--theme-border-strong)', color: 'var(--theme-gold)' }}>
          <History className="h-3.5 w-3.5" />
          Ancien club
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {teamSlug !== 'rb-leipzig' && (
            <Link
              href="/club/rb-leipzig"
              className="rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors hover:border-[var(--theme-gold)]"
              style={{ borderColor: 'var(--theme-border)', color: 'var(--text-secondary)' }}
            >
              RB Leipzig
            </Link>
          )}
          {teamSlug !== 'leganes' && (
            <Link
              href="/club/leganes"
              className="rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors hover:border-[var(--theme-gold)]"
              style={{ borderColor: 'var(--theme-border)', color: 'var(--text-secondary)' }}
            >
              Leganés
            </Link>
          )}
          <Button href={`/club/${currentClubSlug}`} variant="gold" size="sm">
            <span>Club actuel : {currentClubKit.teamName}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* En-tête + silhouette plein pied */}
      <div className="grid items-center gap-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          <SectionHeader
            as="h1"
            eyebrow={`ARCHIVES CLUB · ${kit.shirtNumber !== null ? `N°${kit.shirtNumber}` : 'N° VIA API'} · ${controlStat?.period_label ?? kit.periodLabel}`}
            title={kit.teamName}
            highlight="— Bilan complet"
            subtitle="Bilan complet de son passage au club."
          />

          {/* Les 6 métriques demandées — grille 2x3 compacte sur mobile, 3x2 sur desktop */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {cards.map((card) => {
              const isMissing = card.value === null;
              const Icon = card.icon;
              return (
                <article
                  key={card.label}
                  className="surface-card flex flex-col justify-between rounded-[var(--radius-lg)] p-4 sm:p-6"
                  style={
                    card.accent
                      ? {
                          borderColor: 'var(--theme-border-strong)',
                          boxShadow: 'var(--glow-gold), var(--shadow-card)',
                        }
                      : undefined
                  }
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: card.accent ? 'var(--theme-gold-fill)' : 'var(--theme-chip-bg)',
                        color: card.accent ? 'var(--theme-on-gold)' : 'var(--theme-accent)',
                      }}
                    >
                      <Icon className="h-4 w-4" strokeWidth={2} />
                    </span>
                    <span
                      className="font-[family-name:var(--font-mono)] text-[0.65rem] font-medium uppercase tracking-[0.14em]"
                      style={{ color: card.accent ? 'var(--theme-accent)' : 'var(--text-faint)' }}
                    >
                      {card.number}
                    </span>
                  </div>

                  <p
                    className="mt-4 font-[family-name:var(--font-mono)] font-bold leading-none tabular-nums"
                    style={{
                      fontSize: isMissing ? '1.8rem' : 'clamp(2.2rem, 4vw, 3rem)',
                      color: isMissing
                        ? 'var(--text-faint)'
                        : card.accent
                          ? 'var(--theme-gold)'
                          : 'var(--text-primary)',
                    }}
                    title={isMissing ? 'Donnée en attente de source vérifiée' : undefined}
                  >
                    {isMissing
                      ? '—'
                      : `${card.value!.toLocaleString('fr-FR')}${card.suffix}`}
                  </p>

                  <div className="mt-3 space-y-0.5">
                    <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {card.label}
                    </h2>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {card.sublabel}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs" style={{ borderColor: 'var(--theme-border)', color: 'var(--text-muted)' }}>
            <span>
              Source : <strong style={{ color: 'var(--text-secondary)' }}>{controlStat?.source_name ?? 'En attente'}</strong>
              {controlStat?.as_of_date ? ` · Arrêté au ${formatDateFr(controlStat.as_of_date)}` : ''}
            </span>
            {hasMissing && (
              <span>— : donnée indisponible.</span>
            )}
          </div>

          <div className="pt-2">
            <Button href="/" variant="ghost" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Retour à l’accueil</span>
            </Button>
          </div>
        </div>

        {/* Silhouette HD animée de l'ancien club */}
        <div className="relative mx-auto w-full max-w-[440px] lg:col-span-5">
          {kit.logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={kit.logoUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[75%] w-auto -translate-x-1/2 -translate-y-1/2 select-none object-contain opacity-[0.12]"
            />
          )}
          <LazyKitHeroScene
            kit={kit}
            showFlag={false}
            heightClass="aspect-[3/4]"
          />
        </div>
      </div>
    </div>
  );
}
