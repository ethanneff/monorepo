import { type MetadataRoute } from 'next';
import { site } from '@/src/utils/site';
import { stretch } from '@/src/utils/stretch';

const sitemap = (): MetadataRoute.Sitemap => [
  { url: site.url },
  ...stretch.pages.map(({ path }) => ({ url: `${site.url}${path}` })),
];

export default sitemap;
