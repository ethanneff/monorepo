import { type Metadata } from 'next';
import { site } from '@/src/utils/site';

const EMAIL = 'ethan.t.neff@gmail.com';

const getMailLink = (subject: string, body: string) =>
  `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

/**
Where people get Stretch. Paste each address once the store shows the app. The
page says "Coming to iPhone and Android" until then.
*/
const stores: { apple?: string; google?: string } = {};

export const stretch = {
  deletionLink: getMailLink(
    'Delete my Stretch account',
    'Please delete my Stretch account and everything it stores. I am writing from the email address I sign in with.',
  ),
  description:
    'One small new thing to do each day, and a place to remember it.',
  email: EMAIL,
  mailLink: `mailto:${EMAIL}?subject=Stretch`,
  name: 'Stretch',
  pages: [
    { path: '/stretch', title: 'Stretch' },
    { path: '/stretch/privacy', title: 'Privacy' },
    { path: '/stretch/terms', title: 'Terms' },
    { path: '/stretch/delete-account', title: 'Delete account' },
  ],
  picture: { height: 630, width: 1200 },
  stores,
} as const;

export type StretchPath = (typeof stretch.pages)[number]['path'];

type Page = { description: string; path: StretchPath; title: string };

export const getStretchMetadata = ({
  description,
  path,
  title,
}: Page): Metadata => ({
  description,
  openGraph: {
    description,
    images: {
      ...stretch.picture,
      alt: `${stretch.name}: ${stretch.description}`,
      type: 'image/png',
      url: '/stretch/opengraph-image',
    },
    locale: 'en_US',
    siteName: site.name,
    title,
    type: 'website',
    url: path,
  },
  title,
});
