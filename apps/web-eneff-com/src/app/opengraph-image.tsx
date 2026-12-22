import { ImageResponse } from 'next/og';
import { site } from '@/src/utils/site';

/* eslint-disable react-refresh/only-export-components -- Next.js reads these exports */
export const alt = site.title;
export const contentType = 'image/png';
export const size = { height: 630, width: 1200 };
/* eslint-enable react-refresh/only-export-components */

const OpenGraphImage = () =>
  new ImageResponse(
    <div
      style={{
        backgroundColor: '#0a0a0a',
        color: '#fafafa',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        justifyContent: 'center',
        padding: 96,
        width: '100%',
      }}
    >
      <div style={{ fontSize: 120, letterSpacing: -4 }}>{site.name}</div>
      <div style={{ color: '#a1a1a1', fontSize: 48, marginTop: 24 }}>
        {site.role}
      </div>
      <div style={{ color: '#a1a1a1', fontSize: 32, marginTop: 96 }}>
        eneff.com
      </div>
    </div>,
    size,
  );

export default OpenGraphImage;
