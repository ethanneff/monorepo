import { type Metadata } from 'next';
import { site } from '@/src/utils/site';

const EMAIL = 'ethan.t.neff@gmail.com';

const getMailLink = (subject: string, body: string) =>
  `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

/**
Where people get Oddquest. Paste each address once the store shows the app. The
page says "Coming to iPhone and Android" until then.
*/
const stores: { apple?: string; google?: string } = {};

export const oddquest = {
  deletionLink: getMailLink(
    'Delete my Oddquest account',
    'Please delete my Oddquest account and everything it stores. I am writing from the email address I sign in with.',
  ),
  description:
    'Try something new every day: one small side quest, and a place to remember it.',
  email: EMAIL,
  fullName: 'Oddquest: Daily Side Quests',
  mailLink: `mailto:${EMAIL}?subject=Oddquest`,
  name: 'Oddquest',
  pages: [
    { path: '/oddquest', title: 'Oddquest' },
    { path: '/oddquest/privacy', title: 'Privacy' },
    { path: '/oddquest/terms', title: 'Terms' },
    { path: '/oddquest/delete-account', title: 'Delete account' },
  ],
  picture: { height: 630, width: 1200 },
  stores,
} as const;

export type OddquestPath = (typeof oddquest.pages)[number]['path'];

type Page = { description: string; path: OddquestPath; title: string };

export const getOddquestMetadata = ({
  description,
  path,
  title,
}: Page): Metadata => ({
  description,
  openGraph: {
    description,
    images: {
      ...oddquest.picture,
      alt: `${oddquest.name}: ${oddquest.description}`,
      type: 'image/png',
      url: '/oddquest/opengraph-image',
    },
    locale: 'en_US',
    siteName: site.name,
    title,
    type: 'website',
    url: path,
  },
  title,
});
