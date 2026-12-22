import { type MetadataRoute } from 'next';
import { site } from '@/src/utils/site';

const robots = (): MetadataRoute.Robots => ({
  rules: { allow: '/', userAgent: '*' },
  sitemap: `${site.url}/sitemap.xml`,
});

export default robots;
