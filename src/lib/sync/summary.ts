/**
 * Génère une phrase de résumé en français strictement à partir des statistiques
 * réelles d'un match. Aucun adjectif subjectif ni fait non vérifié n'est inventé.
 */
export interface MatchSummaryInput {
  opponentName: string;
  teamName: string;
  scoreDisplay?: string | null;
  minutesPlayed?: number | null;
  goals?: number | null;
  assists?: number | null;
  keyPasses?: number | null;
  dribblesSuccess?: number | null;
  duelsWon?: number | null;
  shotsOnTarget?: number | null;
  yellowCards?: number | null;
  redCards?: number | null;
  rating?: number | null;
  ratingSource?: string | null;
}

export function buildMatchSummaryFr(input: MatchSummaryInput): string {
  const parts: string[] = [];

  if (typeof input.minutesPlayed === 'number') {
    parts.push(`${input.minutesPlayed} min jouées`);
  }

  if (typeof input.goals === 'number' && input.goals > 0) {
    parts.push(input.goals === 1 ? '1 but' : `${input.goals} buts`);
  }

  if (typeof input.assists === 'number' && input.assists > 0) {
    parts.push(
      input.assists === 1
        ? '1 passe décisive'
        : `${input.assists} passes décisives`
    );
  }

  if (typeof input.shotsOnTarget === 'number' && input.shotsOnTarget > 0) {
    parts.push(
      input.shotsOnTarget === 1
        ? '1 tir cadré'
        : `${input.shotsOnTarget} tirs cadrés`
    );
  }

  if (typeof input.keyPasses === 'number' && input.keyPasses > 0) {
    parts.push(
      input.keyPasses === 1 ? '1 passe clé' : `${input.keyPasses} passes clés`
    );
  }

  if (typeof input.dribblesSuccess === 'number' && input.dribblesSuccess > 0) {
    parts.push(
      input.dribblesSuccess === 1
        ? '1 dribble réussi'
        : `${input.dribblesSuccess} dribbles réussis`
    );
  }

  if (typeof input.duelsWon === 'number' && input.duelsWon > 0) {
    parts.push(
      input.duelsWon === 1 ? '1 duel gagné' : `${input.duelsWon} duels gagnés`
    );
  }

  if (typeof input.redCards === 'number' && input.redCards > 0) {
    parts.push(input.redCards === 1 ? '1 carton rouge' : `${input.redCards} cartons rouges`);
  } else if (typeof input.yellowCards === 'number' && input.yellowCards > 0) {
    parts.push(
      input.yellowCards === 1 ? '1 carton jaune' : `${input.yellowCards} cartons jaunes`
    );
  }

  const header = input.scoreDisplay
    ? `Face à ${input.opponentName} (${input.scoreDisplay}) avec ${input.teamName}`
    : `Face à ${input.opponentName} avec ${input.teamName}`;

  if (parts.length === 0) {
    return `${header} : statistiques individuelles détaillées en attente.`;
  }

  const ratingSuffix =
    typeof input.rating === 'number'
      ? ` — note ${input.rating.toFixed(1).replace('.', ',')}/10${input.ratingSource ? ` (${input.ratingSource})` : ''}`
      : '';

  return `${header} : ${parts.join(', ')}${ratingSuffix}.`;
}
