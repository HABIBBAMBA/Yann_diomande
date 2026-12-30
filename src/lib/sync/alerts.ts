import type { SupabaseClient } from '@supabase/supabase-js';

export interface UnknownClubPayload {
  apiTeamId: number | null;
  teamName: string;
  context: string;
  fixtureId?: number | null;
}

/**
 * Envoie une alerte automatique (Resend, Discord ou Telegram) lorsque l'API
 * renvoie un club absent de `kits.config.ts`.
 * Déduplique via la table `unknown_club_alerts` pour éviter les spams.
 */
export async function notifyUnknownClub(
  supabase: SupabaseClient,
  payload: UnknownClubPayload
): Promise<{ sent: boolean; channel: string | null }> {
  // Vérifier si une alerte a déjà été enregistrée pour ce club
  let query = supabase
    .from('unknown_club_alerts')
    .select('id')
    .ilike('team_name', payload.teamName);

  if (payload.apiTeamId !== null) {
    query = query.eq('api_team_id', payload.apiTeamId);
  }

  const { data: existing } = await query.limit(1).maybeSingle();
  if (existing) {
    return { sent: false, channel: null };
  }

  const messageText = [
    '⚠️ Club inconnu détecté pour Yan Diomandé',
    `Équipe : ${payload.teamName}`,
    `ID API-Football : ${payload.apiTeamId ?? 'inconnu'}`,
    `Contexte : ${payload.context}`,
    payload.fixtureId ? `Fixture API : ${payload.fixtureId}` : null,
    'Action : ajouter une entrée dans src/config/kits.config.ts (maillot neutre affiché en attendant).',
  ]
    .filter(Boolean)
    .join('\n');

  let sentChannel: string | null = null;

  // 1. Email via Resend
  const resendKey = process.env.RESEND_API_KEY;
  const emailFrom = process.env.ALERT_EMAIL_FROM;
  const emailTo = process.env.ALERT_EMAIL_TO;
  if (!sentChannel && resendKey && emailFrom && emailTo) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: emailFrom,
        to: [emailTo],
        subject: `[Yan Diomandé 3D] Club inconnu : ${payload.teamName}`,
        text: messageText,
      }),
    });
    if (res.ok) {
      sentChannel = 'resend';
    }
  }

  // 2. Webhook Discord
  const discordUrl = process.env.DISCORD_WEBHOOK_URL;
  if (!sentChannel && discordUrl) {
    const res = await fetch(discordUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: messageText }),
    });
    if (res.ok) {
      sentChannel = 'discord';
    }
  }

  // 3. Bot Telegram
  const tgToken = process.env.TELEGRAM_BOT_TOKEN;
  const tgChatId = process.env.TELEGRAM_CHAT_ID;
  if (!sentChannel && tgToken && tgChatId) {
    const res = await fetch(
      `https://api.telegram.org/bot${tgToken}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: tgChatId,
          text: messageText,
        }),
      }
    );
    if (res.ok) {
      sentChannel = 'telegram';
    }
  }

  await supabase.from('unknown_club_alerts').insert({
    api_team_id: payload.apiTeamId,
    team_name: payload.teamName,
    alert_channel: sentChannel ?? 'unconfigured',
    payload: payload as unknown as Record<string, unknown>,
  });

  return { sent: Boolean(sentChannel), channel: sentChannel };
}
