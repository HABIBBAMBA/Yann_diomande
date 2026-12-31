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
          backgroundColor: '#082E22',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Bandeau latéral ivoire papier + orange ivoirien */}
        <div
          style={{
            width: '34%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '64px 48px',
            backgroundColor: '#F4F1EA',
            color: '#0B0D11',
            borderRight: '10px solid #F77F00',
          }}
        >
          <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#8F6512' }}>
            Real Madrid · N° 25
          </div>
          <div style={{ fontSize: 112, fontWeight: 800, letterSpacing: '-0.05em', color: '#082E22', lineHeight: 0.9 }}>
            YD
          </div>
          <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#595348' }}>
            Côte d’Ivoire · N° 10
          </div>
        </div>

        {/* Panneau principal émeraude */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '72px 72px',
            color: '#F4F1EA',
          }}
        >
          <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#F77F00' }}>
            Parcours · Stats · Palmarès
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ fontSize: 82, fontWeight: 800, lineHeight: 0.96, letterSpacing: '-0.04em', color: '#F4F1EA' }}>
              Yann Diomandé
            </div>
            <div style={{ fontSize: 30, color: '#D8E2DC' }}>
              D’Abidjan aux nuits du Santiago Bernabéu
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTop: '2px solid #165842',
              paddingTop: '24px',
              fontSize: 18,
              color: '#A9BFB4',
            }}
          >
            <span>Performances · Vestiaire · Trophées · Histoire</span>
            <span style={{ color: '#E6B84C', fontWeight: 700 }}>Site de fan non officiel</span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
