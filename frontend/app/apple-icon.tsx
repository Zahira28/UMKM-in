import { ImageResponse } from 'next/og';

// Ikon saat situs ditambahkan ke layar utama iPhone. Bentuk sama dengan app/icon.svg,
// tapi tanpa sudut membulat karena iOS membulatkannya sendiri.
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#0d6e42' }}>
        <svg width="180" height="180" viewBox="0 0 64 64">
          <path d="M19 17v17a13 13 0 0 0 26 0V17" fill="none" stroke="#fff" strokeWidth="8.5" strokeLinecap="round" />
          <circle cx="47.5" cy="47.5" r="5" fill="#8fdcb0" />
        </svg>
      </div>
    ),
    size,
  );
}
