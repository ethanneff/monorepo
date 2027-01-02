import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, within } from '@testing-library/react';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import fs, { readFileSync } from 'node:fs';
import path from 'node:path';
import { oddquest } from '@/src/utils/oddquest';
import getConfig from '../../../../next.config';
import sitemap from '../../sitemap';
import DeleteAccountPage from '../delete-account/page.oddquest';
import OddquestPage from '../page.oddquest';
import PrivacyPage from '../privacy/page.oddquest';
import TermsPage from '../terms/page.oddquest';

const readLines = (name: string) =>
  readFileSync(
    path.join(process.cwd(), '../mobile-stretch/legal', `${name}.md`),
    'utf8',
  )
    .split('\n')
    .map((line) => line.replace(/^(?:#+|-) /u, ''))
    .filter((line) => line !== '');

const getMail = (name: string) => {
  const { href } = screen.getByRole<HTMLAnchorElement>('link', { name });
  const { pathname, searchParams } = new URL(href);

  return { subject: searchParams.get('subject'), to: pathname };
};

describe('the legal pages', () => {
  it.each([
    ['terms', TermsPage],
    ['privacy', PrivacyPage],
  ])('shows every line of %s.md, in order', (name, Page) => {
    expect.assertions(1);

    render(<Page />);
    const main = screen.getByRole('main').textContent;

    expect(main).toBe(readLines(name).join(''));
  });
});

describe('the delete account page', () => {
  it('starts a request to the address in the policy', () => {
    expect.assertions(2);

    render(<DeleteAccountPage />);
    const { subject, to } = getMail('Ask us by email');

    expect(subject).toBe('Delete my Oddquest account');
    expect(readLines('privacy').join(' ')).toContain(`write to ${to}`);
  });

  it.each([
    'within 30 days',
    'about two months',
    'about 9 months',
    'Resend keeps the sign-in emails',
    'Google, PostHog, and RevenueCat',
    'keeps its own copy of your days, with your notes and photos, until you delete them there too',
    'those days join your new account',
  ])('says "%s", as the policy does', (fact) => {
    expect.assertions(2);

    render(<DeleteAccountPage />);

    expect(readLines('privacy').join(' ')).toContain(fact);
    expect(screen.getByRole('main').textContent).toContain(fact);
  });

  it('does not say that nobody can bring the days back', () => {
    expect.assertions(1);

    render(<DeleteAccountPage />);

    expect(screen.getByRole('main').textContent).not.toContain('Nobody can');
  });

  it('lists what is deleted and what stays, in the policy’s words', () => {
    expect.assertions(2);

    render(<DeleteAccountPage />);
    const [deleted, kept] = screen
      .getByRole('main')
      .textContent.split('What is deleted', 2)[1]
      .split('What is kept, and for how long', 2);

    expect(deleted).toContain('your email address, which we use');
    expect(kept).toContain('error reports, after about 90 days');
  });
});

describe('publishing', () => {
  const { env } = process;

  afterEach(() => {
    jest.restoreAllMocks();
    process.env = env;
  });

  const publish = (terms: string) => {
    process.env = { ...env, NODE_ENV: 'production' };
    jest.spyOn(fs, 'readFileSync').mockReturnValue(terms);

    return getConfig(PHASE_PRODUCTION_BUILD).pageExtensions;
  };

  it('leaves the Oddquest pages out while a legal text has a blank', () => {
    expect.assertions(3);

    const warn = jest.spyOn(console, 'warn').mockReturnValue();

    expect(publish('# Terms\n\n[TO FILL IN: address]')).toStrictEqual([
      'tsx',
      'ts',
    ]);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('leaves out eneff.com/oddquest'),
    );
    expect(sitemap().map(({ url }) => url)).toStrictEqual([
      'https://eneff.com',
    ]);
  });

  it('brings them back once it is filled in', () => {
    expect.assertions(2);

    expect(publish('# Terms\n\n1 Main Street')).toContain('oddquest.tsx');
    expect(
      sitemap().filter(({ url }) => url.includes('/oddquest')),
    ).toHaveLength(4);
  });

  it('gives every file of the Oddquest pages the ending that does this', () => {
    expect.assertions(1);

    const files = fs.globSync('src/app/oddquest/**/*.*', {
      exclude: ['**/__tests__/**'],
    });

    expect(
      files.filter((name) => !name.endsWith('.oddquest.tsx')),
    ).toStrictEqual([]);
  });
});

const getStoreLinks = () =>
  screen
    .queryAllByRole<HTMLAnchorElement>('link', { name: /Get it/u })
    .map(({ href, textContent }) => [textContent, href]);

describe('getting Oddquest', () => {
  const { stores } = oddquest;
  const apple = 'https://apps.apple.com/us/app/oddquest/id1';
  const google = 'https://play.google.com/store/apps/details?id=a.b';

  afterEach(() => {
    delete stores.apple;
    delete stores.google;
  });

  it('says that it is coming before the stores have it', () => {
    expect.assertions(2);

    render(<OddquestPage />);

    expect(screen.getByText('Coming to iPhone and Android.')).toBeTruthy();
    expect(getStoreLinks()).toStrictEqual([]);
  });

  it('leads to both stores after launch', () => {
    expect.assertions(2);

    Object.assign(stores, { apple, google });
    render(<OddquestPage />);

    expect(getStoreLinks()).toStrictEqual([
      ['Get it for iPhone', apple],
      ['Get it for Android', google],
    ]);
    expect(screen.queryByText(/Coming to/u)).toBeNull();
  });

  it('does not promise a store that does not have it yet', () => {
    expect.assertions(2);

    stores.apple = apple;
    render(<OddquestPage />);

    expect(getStoreLinks()).toHaveLength(1);
    expect(screen.getByText('Coming to Android too.')).toBeTruthy();
  });
});

describe('the Oddquest page', () => {
  it('says how to reach us', () => {
    expect.assertions(1);

    render(<OddquestPage />);

    expect(getMail('Email mail@eneff.com')).toStrictEqual({
      subject: 'Oddquest',
      to: 'mail@eneff.com',
    });
  });

  it('leads to the other pages, which the sitemap lists too', () => {
    expect.assertions(2);

    render(<OddquestPage />);
    const links = within(screen.getByRole('navigation'))
      .getAllByRole<HTMLAnchorElement>('link')
      .map(({ pathname }) => pathname);

    expect(links).toStrictEqual([
      '/oddquest',
      '/oddquest/privacy',
      '/oddquest/terms',
      '/oddquest/delete-account',
    ]);
    expect(
      sitemap()
        .map(({ url }) => new URL(url).pathname)
        .filter((page) => page.startsWith('/oddquest')),
    ).toStrictEqual(links);
  });
});
