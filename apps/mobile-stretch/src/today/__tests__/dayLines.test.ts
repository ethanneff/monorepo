import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { renderHook } from '@testing-library/react-native';
import { makeEntry } from '@/rules/testing';
import { useStretch } from '@/store/store';
import { challenges } from '../../challenges/library';
import { getPickReason } from '../../challenges/pickReason';
import { useDayLines } from '../useDayLines';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));
jest.mock('../../challenges/pickReason', () => ({ getPickReason: jest.fn() }));

const day = '2026-12-28';
const reason = jest.mocked(getPickReason);

const getLines = async (source: 'daily' | 'journey', hasMoment = false) => {
  const entry = makeEntry(day, { source, status: 'active' });
  const { result } = await renderHook(() =>
    useDayLines({ day, entry, hasMoment }),
  );

  return result.current.filter((line) => line !== undefined);
};

describe('why a challenge was picked', () => {
  beforeEach(() => {
    reason.mockReturnValue({ category: 'creative', kind: 'rated' });
  });

  it('names the kind that felt longer', async () => {
    await expect(getLines('daily')).resolves.toStrictEqual([
      'Creative days have felt longer to you, so here is another.',
    ]);
  });

  it('names the kind that was swapped away', async () => {
    reason.mockReturnValue({ category: 'social', kind: 'swapped' });

    await expect(getLines('daily')).resolves.toStrictEqual([
      'You swapped something social lately, so here is another kind.',
    ]);
  });

  it('says nothing without a reason', async () => {
    reason.mockReturnValue(undefined);

    await expect(getLines('daily')).resolves.toStrictEqual([]);
  });

  it('gives no reason for a journey, or on a day with words of its own', async () => {
    await expect(getLines('journey')).resolves.toStrictEqual([]);
    await expect(getLines('daily', true)).resolves.toStrictEqual([]);
  });
});

describe('what came of the days before', () => {
  const [challenge] = challenges;
  const waiting = { challenge, day: 4, id: 'play', title: '30 Days of Play' };
  const deleted = makeEntry(day, { deletedAt: 1, id: 'deleted' });

  const getAll = async (hasMoment: boolean) => {
    const entry = makeEntry(day, { status: 'active' });
    const { result } = await renderHook(() =>
      useDayLines({ day, entry, hasMoment, waiting }),
    );

    return result.current;
  };

  beforeEach(() => {
    reason.mockReturnValue(undefined);
    useStretch.setState({ entries: { deleted } });
  });

  it('says that a journey waits, and why a day is open again', async () => {
    await expect(getAll(false)).resolves.toStrictEqual([
      'Your free days of 30 Days of Play are done. Day 4 is waiting below.',
      'You deleted what you saved today, so today is open again.',
    ]);
  });

  it('says one thing at most on a day with words of its own', async () => {
    await expect(getAll(true)).resolves.toStrictEqual([
      undefined,
      'You deleted what you saved today, so today is open again.',
    ]);
  });
});
