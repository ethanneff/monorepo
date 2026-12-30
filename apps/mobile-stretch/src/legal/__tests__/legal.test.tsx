import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { fakeNavigation } from '@/testing/fakeNavigation';
import { LegalScreen } from '../Legal';
import { privacy } from '../privacy';
import { terms } from '../terms';

const open = (page: 'privacy' | 'terms') =>
  render(<LegalScreen route={{ params: { page } }} />);

const getHeadings = () =>
  screen
    .getAllByRole('header')
    .map(
      ({ props }) =>
        (props as { accessibilityLabel: string }).accessibilityLabel,
    );

describe('legal screen', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ['terms', terms],
    ['privacy', privacy],
  ] as const)('shows every part of the %s in order', async (page, text) => {
    expect.assertions(2);

    await open(page);

    expect(getHeadings()).toStrictEqual([
      text.title,
      ...text.sections.map(({ title }) => title),
    ]);
    expect(
      text.sections
        .flatMap(({ blocks }) => blocks.flat())
        .filter((words) => screen.queryAllByText(words).length === 0),
    ).toStrictEqual([]);
  });

  it('leads from the terms to the privacy policy', async () => {
    expect.assertions(1);

    await open('terms');
    await fireEvent.press(
      screen.getByRole('button', { name: 'Read the privacy policy' }),
    );

    expect(fakeNavigation.push).toHaveBeenCalledWith('Legal', {
      page: 'privacy',
    });
  });

  it('writes to the person who answers', async () => {
    expect.assertions(1);

    const openLink = jest.spyOn(Linking, 'openURL').mockResolvedValue();
    await open('privacy');
    await fireEvent.press(
      screen.getByRole('button', { name: 'Write to Ethan Neff' }),
    );

    expect(openLink).toHaveBeenCalledWith(
      'mailto:ethan.t.neff@gmail.com?subject=Oddquest',
    );
  });

  it.each(['terms', 'privacy'] as const)(
    'opens the same %s on the web',
    async (page) => {
      expect.assertions(1);

      const openLink = jest.spyOn(Linking, 'openURL').mockResolvedValue();
      await open(page);
      await fireEvent.press(
        screen.getByRole('button', { name: 'Open this page on eneff.com' }),
      );

      expect(openLink).toHaveBeenCalledWith(
        `https://eneff.com/oddquest/${page}`,
      );
    },
  );

  it('shows the web address when the phone can’t open it', async () => {
    expect.assertions(1);

    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('No browser'));
    await open('terms');
    await fireEvent.press(
      screen.getByRole('button', { name: 'Open this page on eneff.com' }),
    );

    await expect(
      screen.findByText(
        'This phone can’t open it. The address is https://eneff.com/oddquest/terms.',
      ),
    ).resolves.toBeTruthy();
  });

  it('still shows where to write when the phone has no email app', async () => {
    expect.assertions(1);

    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('No app'));
    await open('privacy');
    await fireEvent.press(
      screen.getByRole('button', { name: 'Write to Ethan Neff' }),
    );

    await expect(
      screen.findByText(
        'This phone has no email app. The address is ethan.t.neff@gmail.com.',
      ),
    ).resolves.toBeTruthy();
  });
});
