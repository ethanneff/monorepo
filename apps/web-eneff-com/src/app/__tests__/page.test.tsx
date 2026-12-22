import { beforeEach, describe, expect, it } from '@jest/globals';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { ThemeProvider } from 'next-themes';
import Home from '../page';

const mockSystemTheme = (system: 'dark' | 'light') => {
  Object.defineProperty(globalThis, 'matchMedia', {
    configurable: true,
    value: (query: string) => ({
      addListener: () => null,
      matches: query.includes(system),
      removeListener: () => null,
    }),
  });
};

const renderWithTheme = () =>
  render(
    <ThemeProvider attribute="class">
      <Home />
    </ThemeProvider>,
  );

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

  it('should follow a light system preference', () => {
    expect.assertions(1);

    mockSystemTheme('light');
    renderWithTheme();

    expect(isDark()).toBe(false);
  });

  it('should keep the toggled theme on the next visit', () => {
    expect.assertions(2);

    mockSystemTheme('dark');
    const { unmount } = renderWithTheme();
    fireEvent.click(screen.getByLabelText('Toggle theme'));

    expect(isDark()).toBe(false);

    unmount();
    document.documentElement.className = 'dark';
    renderWithTheme();

    expect(isDark()).toBe(false);
  });
});
