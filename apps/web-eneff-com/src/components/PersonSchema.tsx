import { site } from '@/src/utils/site';

const schema = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'Person',
  jobTitle: site.role,
  name: site.name,
  sameAs: [
    'https://github.com/ethanneff',
    'https://linkedin.com/in/ethanneff',
    'https://x.com/ethanneff',
  ],
  url: site.url,
});

export const PersonSchema = () => (
  <script
    // eslint-disable-next-line react/no-danger, @eslint-react/dom-no-dangerously-set-innerhtml -- constant string, no user input
    dangerouslySetInnerHTML={{ __html: schema }}
    type="application/ld+json"
  />
);
