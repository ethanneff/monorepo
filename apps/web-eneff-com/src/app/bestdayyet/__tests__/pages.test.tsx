import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import DeleteAccountPage from '../delete-account/page.bestdayyet';
import BestDayYetPage from '../page.bestdayyet';
import PrivacyPage from '../privacy/page.bestdayyet';
import TermsPage from '../terms/page.bestdayyet';

const readLines = (name: string) =>
  readFileSync(
    path.join(process.cwd(), '../mobile-perfectday/legal', `${name}.md`),
    'utf8',
  )
    .split('\n')
    .map((line) => line.replace(/^(?:#+|-) /u, ''))
    .filter((line) => line !== '');

describe('the pages of Best Day Yet', () => {
  it.each([
    ['terms', TermsPage],
    ['privacy', PrivacyPage],
  ])('show every line of %s.md, in order', (name, Page) => {
    expect.assertions(1);

    render(<Page />);

    expect(screen.getByRole('main').textContent).toBe(readLines(name).join(''));
  });

  it('let someone ask for deletion without the app, as the policy says', () => {
    expect.assertions(3);

    render(<DeleteAccountPage />);

    const { href } = screen.getByRole<HTMLAnchorElement>('link', {
      name: 'Ask us by email',
    });

    expect(new URL(href).searchParams.get('subject')).toBe(
      'Delete my Best Day Yet account',
    );
    expect(screen.getByRole('main').textContent).toContain('within 30 days');
    expect(readLines('privacy').join(' ')).toContain('within 30 days');
  });

  it('say what the app is, and where to get help', () => {
    expect.assertions(2);

    render(<BestDayYetPage />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Best Day Yet',
    );
    expect(screen.getByRole('main').textContent).toContain('See Plus');
  });
});
