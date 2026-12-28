import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, within } from '@testing-library/react';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import fs, { readFileSync } from 'node:fs';
import path from 'node:path';
import getConfig from '../../../../next.config';
import sitemap from '../../sitemap';
import DeleteAccountPage from '../delete-account/page.stretch';
import StretchPage from '../page.stretch';
import PrivacyPage from '../privacy/page.stretch';
import TermsPage from '../terms/page.stretch';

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

    expect(subject).toBe('Delete my Stretch account');
    expect(readLines('privacy').join(' ')).toContain(`write to ${to}`);
  });

  it.each([
    'within 30 days',
    'about two months',
    'about 9 months',
    'Google, PostHog, and RevenueCat',
  ])('says "%s", as the policy does', (fact) => {
    expect.assertions(2);

    render(<DeleteAccountPage />);

    expect(readLines('privacy').join(' ')).toContain(fact);
    expect(screen.getByRole('main').textContent).toContain(fact);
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

  it('leaves the Stretch pages out while a legal text has a blank', () => {
    expect.assertions(3);

    const warn = jest.spyOn(console, 'warn').mockReturnValue();

    expect(publish('# Terms\n\n[TO FILL IN: address]')).toStrictEqual([
      'tsx',
      'ts',
    ]);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('leaves out eneff.com/stretch'),
    );
    expect(sitemap().map(({ url }) => url)).toStrictEqual([
      'https://eneff.com',
    ]);
  });

  it('brings them back once it is filled in', () => {
    expect.assertions(2);

    expect(publish('# Terms\n\n1 Main Street')).toContain('stretch.tsx');
    expect(sitemap()).toHaveLength(5);
  });

  it('gives every file of the Stretch pages the ending that does this', () => {
    expect.assertions(1);

    const files = fs.globSync('src/app/stretch/**/*.*', {
      exclude: ['**/__tests__/**'],
    });

    expect(
      files.filter((name) => !name.endsWith('.stretch.tsx')),
    ).toStrictEqual([]);
  });
});

describe('the Stretch page', () => {
  it('says how to reach us', () => {
    expect.assertions(1);

    render(<StretchPage />);

    expect(getMail('Email ethan.t.neff@gmail.com')).toStrictEqual({
      subject: 'Stretch',
      to: 'ethan.t.neff@gmail.com',
    });
  });

  it('leads to the other pages, which the sitemap lists too', () => {
    expect.assertions(2);

    render(<StretchPage />);
    const links = within(screen.getByRole('navigation'))
      .getAllByRole<HTMLAnchorElement>('link')
      .map(({ pathname }) => pathname);

    expect(links).toStrictEqual([
      '/stretch',
      '/stretch/privacy',
      '/stretch/terms',
      '/stretch/delete-account',
    ]);
    expect(sitemap().map(({ url }) => new URL(url).pathname)).toStrictEqual([
      '/',
      ...links,
    ]);
  });
});
