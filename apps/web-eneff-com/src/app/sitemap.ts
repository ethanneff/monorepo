import { type MetadataRoute } from 'next';
import { BEST_DAY_YET, bestDayYet } from '@/src/utils/bestdayyet';
import { oddquest } from '@/src/utils/oddquest';
import { findBlanks } from '@/src/utils/readLegal';
import { site } from '@/src/utils/site';

const sitemap = (): MetadataRoute.Sitemap => [
  { url: site.url },
  ...[
    ...(findBlanks().length === 0 ? oddquest.pages : []),
    ...(findBlanks(BEST_DAY_YET).length === 0 ? bestDayYet.pages : []),
  ].map(({ path }) => ({ url: `${site.url}${path}` })),
];

export default sitemap;
