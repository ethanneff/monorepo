import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { getChallenge } from '../../challenges/library';
import { CARD_NOTE } from '../../plus/cardCopy';
import { at } from '../../store/testing';
import { LARGEST_TEXT, setTextSize } from '../../ui/testing';
import { getTodayEntry, openApp } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

/** How far down the page some words come. */
const find = (text: string | undefined): number =>
  JSON.stringify(screen.toJSON()).indexOf(String(text));

const findChallenge = () =>
  find(getChallenge(getTodayEntry().challengeId)?.text);

describe('news and today’s challenge', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at('2026-12-28', 9) });
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
  });

  afterEach(() => {
    setTextSize(1);
    jest.useRealTimers();
  });

  it.each([
    { day: 'day7', news: 'Your week is ready', store: 'free' },
    { day: 'day14', news: CARD_NOTE, store: 'grace' },
  ] as const)(
    'puts "$news" below it at large text only',
    async ({ day, news, store }) => {
      setTextSize(1);
      await openApp(day, { store });

      expect(find(news)).toBeGreaterThan(-1);
      expect(find(news)).toBeLessThan(findChallenge());

      await screen.unmount();
      setTextSize(LARGEST_TEXT);
      await openApp(day, { store });

      expect(find(news)).toBeGreaterThan(findChallenge());
    },
  );
});
