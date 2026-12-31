import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import { getControlStatForTeam, loadSiteData } from '@/lib/stats/queries';
import { HistoryTimeline } from '@/components/HistoryTimeline';

function findRoxanePhotoUrl(): string | null {
  const candidates = ['roxane.jpg', 'roxane.jpeg', 'roxane.png', 'roxane.webp'];
  for (const file of candidates) {
    const abs = path.join(process.cwd(), 'public', 'images', 'tribute', file);
    if (fs.existsSync(abs)) {
      return `/images/tribute/${file}`;
    }
  }
  return null;
}

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Histoire & Origines',
  description:
    'De la terre d’Abidjan aux nuits du Santiago Bernabéu : le parcours public et émouvant de Yann Diomandé.',
};

function computeAgeYears(birthIso: string | null, atIso: string | null): number | null {
  if (!birthIso || !atIso) return null;
  const birth = new Date(`${birthIso.slice(0, 10)}T12:00:00Z`);
  const target = new Date(`${atIso.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(birth.getTime()) || Number.isNaN(target.getTime())) return null;
  let age = target.getUTCFullYear() - birth.getUTCFullYear();
  const m = target.getUTCMonth() - birth.getUTCMonth();
  if (m < 0 || (m === 0 && target.getUTCDate() < birth.getUTCDate())) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

export default async function HistoirePage() {
  const { profile, milestones, controlStats } = await loadSiteData();

  const birthDate = profile?.birth_date ?? '2006-11-14';
  const birthPlace = profile?.birth_place ?? 'Abidjan';
  const todayIso = new Date().toISOString().slice(0, 10);

  const firstCap = milestones.find((m) => m.milestone_key === 'first-cap-civ-2025-10-10');
  const realTransfer = milestones.find((m) => m.milestone_key === 'sign-real-madrid-2026-08-06');

  const currentAge = computeAgeYears(birthDate, todayIso);
  const firstCapAge = computeAgeYears(birthDate, firstCap?.milestone_date ?? '2025-10-10');
  const realTransferAge = computeAgeYears(
    birthDate,
    realTransfer?.milestone_date ?? '2026-08-06'
  );

  const actStats = {
    'cote-divoire': {
      matches: getControlStatForTeam(controlStats, 'cote-divoire')?.matches ?? null,
      goals: getControlStatForTeam(controlStats, 'cote-divoire')?.goals ?? null,
    },
    leganes: {
      matches: getControlStatForTeam(controlStats, 'leganes')?.matches ?? null,
      goals: getControlStatForTeam(controlStats, 'leganes')?.goals ?? null,
    },
    'rb-leipzig': {
      matches: getControlStatForTeam(controlStats, 'rb-leipzig')?.matches ?? null,
      goals: getControlStatForTeam(controlStats, 'rb-leipzig')?.goals ?? null,
    },
    'real-madrid': {
      matches: getControlStatForTeam(controlStats, 'real-madrid')?.matches ?? null,
      goals: getControlStatForTeam(controlStats, 'real-madrid')?.goals ?? null,
    },
  };

  const roxanePhotoUrl = findRoxanePhotoUrl();

  return (
    <div
      className="min-h-[calc(100dvh-4rem)] theme-transition"
      style={{ color: 'var(--text-primary)' }}
    >
      <HistoryTimeline
        milestones={milestones}
        birthDate={birthDate}
        birthPlace={birthPlace}
        currentAge={currentAge}
        firstCapAge={firstCapAge}
        realTransferAge={realTransferAge}
        actStats={actStats}
        roxanePhotoUrl={roxanePhotoUrl}
      />
    </div>
  );
}
