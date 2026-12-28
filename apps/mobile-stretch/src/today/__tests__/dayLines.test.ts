import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { renderHook } from '@testing-library/react-native';
import { makeEntry } from '@/rules/testing';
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
