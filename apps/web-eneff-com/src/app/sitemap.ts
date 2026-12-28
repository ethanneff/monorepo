import { type MetadataRoute } from 'next';
import { findBlanks } from '@/src/utils/readLegal';
import { site } from '@/src/utils/site';
import { stretch } from '@/src/utils/stretch';

const sitemap = (): MetadataRoute.Sitemap => [
  { url: site.url },
  ...(findBlanks().length === 0 ? stretch.pages : []).map(({ path }) => ({
    url: `${site.url}${path}`,
  })),
];

export default sitemap;
