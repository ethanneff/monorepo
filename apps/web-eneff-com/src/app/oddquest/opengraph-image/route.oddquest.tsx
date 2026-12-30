import { ImageResponse } from 'next/og';
import { OddquestIcon } from '@/src/components/OddquestIcon';
import { oddquest } from '@/src/utils/oddquest';

// Made once, with the build.
// eslint-disable-next-line react-refresh/only-export-components -- Next.js reads this export
export const dynamic = 'force-static';

/**
The picture a link to Oddquest shows. Next.js finds a file called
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
      <OddquestIcon size={144} />
      <div style={{ fontSize: 120, letterSpacing: -4, marginTop: 32 }}>
        {oddquest.name}
      </div>
      <div style={{ color: '#a1a1a1', fontSize: 44, marginTop: 8 }}>
        {oddquest.description}
      </div>
    </div>,
    oddquest.picture,
  );
