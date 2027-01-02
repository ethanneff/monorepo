import { type Metadata } from 'next';

const EMAIL = 'mail@eneff.com';

/** The folder of the app, which holds its legal texts. */
export const BEST_DAY_YET = 'mobile-perfectday';

export const bestDayYet = {
  deletionLink: `mailto:${EMAIL}?subject=${encodeURIComponent('Delete my Best Day Yet account')}&body=${encodeURIComponent('Please delete my Best Day Yet account and everything it stores. I am writing from the email address I sign in with.')}`,
  description:
    'Build your day from tiny checklists, with a little sun that grows along.',
  email: EMAIL,
  mailLink: `mailto:${EMAIL}?subject=${encodeURIComponent('Best Day Yet')}`,
  name: 'Best Day Yet',
  pages: [
    { path: '/bestdayyet', title: 'Best Day Yet' },
    { path: '/bestdayyet/privacy', title: 'Privacy' },
    { path: '/bestdayyet/terms', title: 'Terms' },
    { path: '/bestdayyet/delete-account', title: 'Delete account' },
  ],
} as const;

type Page = {
  description: string;
  path: (typeof bestDayYet.pages)[number]['path'];
  title: string;
};

export const getBestDayYetMetadata = ({
  description,
  path,
  title,
}: Page): Metadata => ({
  description,
  openGraph: {
    description,
    locale: 'en_US',
    siteName: bestDayYet.name,
    title,
    type: 'website',
    url: path,
  },
  title,
});
