import { type MetadataRoute } from 'next';
import { site } from '@/src/utils/site';

const sitemap = (): MetadataRoute.Sitemap => [{ url: site.url }];

export default sitemap;
