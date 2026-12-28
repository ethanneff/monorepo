import { describe, expect, it } from '@jest/globals';
import { render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import sitemap from '../../sitemap';
import DeleteAccountPage from '../delete-account/page';
import StretchPage from '../page';
import PrivacyPage from '../privacy/page';
import TermsPage from '../terms/page';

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
