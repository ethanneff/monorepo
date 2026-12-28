import { ImageResponse } from 'next/og';
import { StretchIcon } from '@/src/components/StretchIcon';
import { stretch } from '@/src/utils/stretch';

// Made once, with the build.
// eslint-disable-next-line react-refresh/only-export-components -- Next.js reads this export
export const dynamic = 'force-static';

/**
The picture a link to Stretch shows. Next.js finds a file called
`opengraph-image.tsx` by itself, but not with the ending of these pages.
*/
export const GET = () =>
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
    stretch.picture,
  );
