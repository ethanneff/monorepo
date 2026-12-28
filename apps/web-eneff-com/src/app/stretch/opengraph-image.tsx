import { ImageResponse } from 'next/og';
import { StretchIcon } from '@/src/components/StretchIcon';
import { stretch } from '@/src/utils/stretch';

/* eslint-disable react-refresh/only-export-components -- Next.js reads these exports */
export const alt = `${stretch.name}: ${stretch.description}`;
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
      <StretchIcon size={144} />
      <div style={{ fontSize: 120, letterSpacing: -4, marginTop: 32 }}>
        {stretch.name}
      </div>
      <div style={{ color: '#a1a1a1', fontSize: 44, marginTop: 8 }}>
        {stretch.description}
      </div>
    </div>,
    size,
  );

export default OpenGraphImage;
