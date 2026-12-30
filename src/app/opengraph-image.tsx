import { ImageResponse } from 'next/og';

export const alt = 'Yann Diomandé — Parcours, statistiques et trophées';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 84px',
          background:
            'radial-gradient(ellipse 75% 60% at 80% 15%, rgba(224,184,101,0.28) 0%, rgba(10,11,16,0) 65%), linear-gradient(145deg, #14100A 0%, #0A0B10 60%, #061A14 100%)',
          color: '#FFFBF2',
          fontFamily: 'Georgia, serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            fontSize: 20,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: '#E0B865',
            fontFamily: 'sans-serif',
          }}
        >
          <span>Real Madrid · N° 25</span>
          <span style={{ opacity: 0.45 }}>|</span>
          <span>Côte d’Ivoire · N° 10</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div
            style={{
              fontSize: 96,
              fontWeight: 600,
              lineHeight: 0.98,
              letterSpacing: '-0.02em',
              color: '#FFFBF2',
            }}
          >
            Yann Diomandé
          </div>
          <div
            style={{
              fontSize: 34,
              fontStyle: 'italic',
              color: '#F2CC76',
            }}
          >
            D’Abidjan aux nuits du Santiago Bernabéu
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid rgba(224,184,101,0.28)',
            paddingTop: '24px',
            fontSize: 20,
            color: 'rgba(255,251,242,0.68)',
            fontFamily: 'sans-serif',
          }}
        >
          <span>Performances · Vestiaire · Salle des Trophées · Histoire</span>
          <span style={{ color: '#E0B865' }}>Site de fan non officiel</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
