import { ImageResponse } from 'next/og';

export const size = { width: 32, height: 32 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '8px',
          background: 'linear-gradient(145deg, #17120A 0%, #0A0B10 100%)',
          border: '1.5px solid #E0B865',
          color: '#FCE9B0',
          fontSize: 15,
          fontWeight: 700,
          letterSpacing: '-0.04em',
          fontFamily: 'Georgia, serif',
        }}
      >
        YD
      </div>
    ),
    { ...size }
  );
}
