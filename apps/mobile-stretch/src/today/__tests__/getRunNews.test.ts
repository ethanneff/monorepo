import { describe, expect, it } from '@jest/globals';
import { addDays } from '@/rules/days';
import { makeEntry } from '@/rules/testing';
import { getRunNews } from '../getRunNews';

const monday = '2026-12-21';

const make = (offsets: number[]) =>
  offsets.map((offset) => makeEntry(addDays(monday, offset)));

const visit = (offset: number) =>
  makeEntry(addDays(monday, offset), { status: 'active' });

const getNews = (entries: Parameters<typeof getRunNews>[0], offset: number) =>
  getRunNews(entries, addDays(monday, offset));

const ENDS =
  'A rest day would end your 5 days in a row. Something small today keeps them going.';
const ENDED =
  'Your 5 days in a row ended, and that’s all right. All 5 days you saved are still here, and today can be the next one.';

describe('getRunNews', () => {
  it('says when a miss today would end the run', () => {
    // Monday to Thursday after a Sunday, then two rest days.
    expect(getNews(make([-1, 0, 1, 2, 3]), 6)).toBe(ENDS);
  });

  it('says nothing while a rest day is left', () => {
    expect(getNews(make([-1, 0, 1, 2, 3]), 5)).toBeUndefined();
  });

  it('says nothing once something is finished today', () => {
    expect(getNews(make([-1, 0, 1, 2, 3, 6]), 6)).toBeUndefined();
  });

  it('says nothing about a run of one day', () => {
    expect(getNews(make([0]), 3)).toBeUndefined();
    expect(getNews(make([0]), 5)).toBeUndefined();
  });

  it('says once that a run ended, with what is kept', () => {
    const entries = make([-3, -2, -1, 0, 1]);

    expect(getNews(entries, 5)).toBe(ENDED);
    expect(getNews([...entries, visit(5)], 5)).toBe(ENDED);
    expect(getNews([...entries, visit(5)], 6)).toBeUndefined();
  });

  it('says it on the first visit after the end, not before', () => {
    const entries = [...make([-3, -2, -1, 0, 1]), visit(3)];

    expect(getNews(entries, 5)).toBe(ENDED);
  });

  it('leaves a longer break to the welcome back', () => {
    expect(getNews(make([-3, -2, -1, 0, 1]), 8)).toBeUndefined();
  });
});
