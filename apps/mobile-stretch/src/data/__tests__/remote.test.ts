import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { AccountError } from '@shared/sync';
import { makeEntry } from '@/rules/testing';
import { fetchEntries, fetchSettings, push } from '../remote';

const NOTE = 'marker-word';

jest.mock('../client', () => {
  // What Postgres says about a row it refuses quotes all of the row.
  const answer = () =>
    Promise.resolve({
      data: null,
      error: {
        code: '23514',
        details: `Failing row contains (a, ${NOTE}).`,
        hint: NOTE,
        message: `new row violates a check: ${NOTE}`,
      },
      status: 400,
    });

  return {
    supabase: {
      from: () => ({
        select: () => ({ retry: () => ({ maybeSingle: answer }) }),
      }),
      rpc: answer,
    },
  };
});

const readAll = (error: unknown): string =>
  error instanceof Error
    ? [
        error.message,
        error.stack,
        readAll(error.cause),
        JSON.stringify(error, Object.getOwnPropertyNames(error)),
      ].join(' ')
    : JSON.stringify(error ?? '');

describe('an error from the account', () => {
  const caught: unknown[] = [];

  beforeEach(async () => {
    caught.length = 0;

    for (const ask of [
      () => push([makeEntry('2026-12-28', { note: NOTE })]),
      () => fetchEntries(undefined),
      fetchSettings,
    ]) {
      try {
        // eslint-disable-next-line no-await-in-loop -- one after the other
        await ask();
      } catch (error) {
        caught.push(error);
      }
    }
  });

  it('never carries what someone wrote', () => {
    expect(caught).toHaveLength(3);
    expect(caught.map((error) => readAll(error)).join(' ')).not.toContain(NOTE);
  });

  it('says what kind of failure it was', () => {
    expect(caught.every((error) => error instanceof AccountError)).toBe(true);
    expect(caught.map((error) => (error as Error).message)).toStrictEqual(
      caught.map(() => 'The account did not answer: 400 23514'),
    );
  });
});
