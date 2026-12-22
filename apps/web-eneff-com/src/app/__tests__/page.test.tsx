import { beforeEach, describe, expect, it } from '@jest/globals';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { themeScript } from '@/src/utils/theme';
import Home from '../page';

const mockSystemTheme = (system: 'dark' | 'light') => {
  Object.defineProperty(globalThis, 'matchMedia', {
    configurable: true,
    value: (query: string) => ({ matches: query.includes(system) }),
  });
};

const runThemeScript = () => {
  const script = document.createElement('script');
  script.textContent = themeScript;
  document.head.append(script);
  script.remove();
};

const isDark = () => document.documentElement.classList.contains('dark');

describe('page', () => {
  it('should render', () => {
    expect.assertions(1);

    render(<Home />);

    expect(screen.getByText('Ethan Neff')).toBeTruthy();
  });

  it('should link every navigation item to a section on the page', () => {
    expect.assertions(1);

    render(<Home />);
    const targets = within(screen.getByRole('navigation'))
      .getAllByRole<HTMLAnchorElement>('link')
      // eslint-disable-next-line testing-library/no-node-access -- hash links resolve by id
      .map((link) => document.querySelector(link.hash));

    expect(targets.map((target) => target?.id)).toStrictEqual([
      'intro',
      'work',
      'skills',
      'connect',
    ]);
  });
});

describe('theme', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = 'dark';
  });

  it('should follow the system preference when nothing is saved', () => {
    expect.assertions(2);

    mockSystemTheme('light');
    runThemeScript();

    expect(isDark()).toBe(false);

    mockSystemTheme('dark');
    runThemeScript();

    expect(isDark()).toBe(true);
  });

  it('should restore the toggled theme on the next visit', () => {
    expect.assertions(2);

    mockSystemTheme('dark');
    render(<Home />);
    fireEvent.click(screen.getByLabelText('Toggle theme'));

    expect(isDark()).toBe(false);

    document.documentElement.className = 'dark';
    runThemeScript();

    expect(isDark()).toBe(false);
  });
});
