import { describe, expect, it } from '@jest/globals';
import { addDays, getDay } from '@/rules/days';
import { at } from '@/store/testing';
import { type Category, type Entry } from '@/types';
import { categories } from '@/ui/categories';
import { planReminders, planTrialReminder } from '../plan';
import { afterMemory, everyday, lastDay } from '../texts';

const TODAY = '2026-12-28';
const reminder = { hour: 9, minute: 0 };

const makeEntry = (day: string, changes: Partial<Entry> = {}): Entry => ({
  challengeId: 'creative-001',
  day,
  finishedAt: at(day, 10),
  id: day,
  note: 'Dinner with Sam at the clinic',
  source: 'daily',
  status: 'done',
  updatedAt: at(day, 10),
  ...changes,
});

const plan = (entries: Entry[] = [], now = at(TODAY, 8)) =>
  planReminders({ entries, now, reminder });

const getWords = ({ body, title }: { body: string; title: string }) =>
  `${title} ${body}`;

describe('planReminders', () => {
  it('plans one a day for 14 days, at the chosen time', () => {
    const planned = planReminders({
      entries: [],
      now: at(TODAY, 8),
      reminder: { hour: 19, minute: 30 },
    });

    expect(planned.map((item) => getDay(item.at))).toStrictEqual(
      Array.from({ length: 14 }, (_, index) => addDays(TODAY, index)),
    );
    expect(
      new Set(
        planned.map((item) => new Date(item.at).toTimeString().slice(0, 5)),
      ),
    ).toStrictEqual(new Set(['19:30']));
  });

  it('keeps the chosen time when the clocks change', () => {
    const planned = plan([], at('2027-03-07', 8));

    expect(planned.map((item) => new Date(item.at).getHours())).toStrictEqual(
      Array.from({ length: 14 }, () => 9),
    );
  });

  it('leaves today out once its time has passed', () => {
    expect(getDay(plan([], at(TODAY, 9))[0].at)).toBe('2026-12-29');
    expect(plan([], at(TODAY, 9))).toHaveLength(14);
  });

  it('leaves today out once something was finished today', () => {
    expect(getDay(plan([makeEntry(TODAY)])[0].at)).toBe('2026-12-29');
  });

  it('still reminds when today was only opened or swapped', () => {
    const entries = [
      makeEntry(TODAY, { finishedAt: undefined, status: 'active' }),
      makeEntry(TODAY, { finishedAt: undefined, status: 'swapped' }),
    ];

    expect(getDay(plan(entries)[0].at)).toBe(TODAY);
  });

  it('says on the fourteenth that it will stay quiet', () => {
    const planned = plan();

    expect(planned.at(-1)).toMatchObject(lastDay);
    expect(planned.slice(0, -1).map((item) => getWords(item))).not.toContain(
      getWords(lastDay),
    );
  });

  it('never uses the same words twice in one plan', () => {
    const planned = plan([makeEntry('2026-12-27'), makeEntry(TODAY)]);

    expect(new Set(planned.map((item) => getWords(item))).size).toBe(14);
  });

  it('never repeats yesterday for someone who comes every day of a year', () => {
    const entries: Entry[] = [];
    const received: string[] = [];

    for (let day = TODAY; day < '2027-12-28'; day = addDays(day, 1)) {
      received.push(getWords(plan(entries, at(day, 8))[0]));
      entries.push(makeEntry(day));
    }

    expect(
      received.filter((words, index) => words === received[index - 1]),
    ).toStrictEqual([]);
    expect(new Set(received).size).toBeGreaterThanOrEqual(40);
  });

  it('names yesterday only when something was finished yesterday', () => {
    const days = Array.from({ length: 12 }, (_, index) =>
      addDays(TODAY, index),
    );

    const withMemory = days.map((day) =>
      getWords(plan([makeEntry(addDays(day, -1))], at(day, 8))[0]),
    );
    const without = days.map((day) => getWords(plan([], at(day, 8))[0]));

    expect(withMemory.some((words) => /yesterday/iu.test(words))).toBe(true);
    expect(without.some((words) => /yesterday/iu.test(words))).toBe(false);
  });

  it('never shows a note or a challenge on the lock screen', () => {
    const words = Object.keys(categories).flatMap((category) =>
      Array.from({ length: 12 }, (_, index) => {
        const day = addDays(TODAY, index);
        const entry = makeEntry(addDays(day, -1), {
          challengeId: `${category as Category}-001`,
        });

        return getWords(plan([entry], at(day, 8))[0]);
      }),
    );

    expect(words.join(' ')).not.toMatch(/Sam|clinic|museum|satellite/u);
  });
});

describe('reminder texts', () => {
  it('puts the right article before every kind of challenge', () => {
    const words = afterMemory.flatMap((make) =>
      ['adventurous', 'creative'].map((kind) => make(kind).body),
    );

    expect(words.join(' ')).not.toMatch(/\b(?:a adventurous|an creative)/u);
    expect(words.join(' ')).toMatch(/an adventurous/u);
  });

  it('has at least 40, all different', () => {
    expect(new Set(everyday.map(({ title }) => title)).size).toBe(
      everyday.length,
    );
    expect(new Set(everyday.map(({ body }) => body)).size).toBe(
      everyday.length,
    );
    expect(everyday.length).toBeGreaterThanOrEqual(40);
  });

  it('never scolds, and fits a lock screen', () => {
    const texts = [...everyday, lastDay];

    expect(Math.max(...texts.map(({ title }) => title.length))).toBeLessThan(
      39,
    );
    expect(Math.max(...texts.map(({ body }) => body.length))).toBeLessThan(111);
    expect(texts.map((text) => getWords(text)).join(' ')).not.toMatch(
      /!|don’t lose|forg[eo]t|hurry|last chance|miss(?:ed|ing)?\b|still haven’t|streak/iu,
    );
  });
});

describe('planTrialReminder', () => {
  const trial = {
    endsAt: at('2027-01-08', 15),
    isActive: true,
    isTrial: true,
    willRenew: true,
  };

  it('comes two days before a trial becomes a paid plan', () => {
    const planned = planTrialReminder({
      now: at(TODAY),
      subscription: trial,
    });

    expect(planned?.at).toBe(at('2027-01-06', 15));
    expect(planned?.title).toBe('Your free trial ends Friday, January 8');
    expect(planned?.body).toContain('at least 24 hours before the trial ends');
  });

  it('says last what the trial gave, so nothing hides how to cancel', () => {
    const getBody = (entries: Entry[]) =>
      planTrialReminder({ entries, now: at(TODAY), subscription: trial })?.body;
    const extra = makeEntry('2026-12-28', {
      finishedAt: at('2026-12-28', 16),
      source: 'extra',
    });

    expect(getBody([extra])).toMatch(
      /before the trial ends\. So far: 1 day, 1 memory, and 1 extra\.$/u,
    );
    expect(getBody([])).not.toContain('So far');
  });

  it('does not wake anyone, and is never later than two days before', () => {
    const getAt = (endsAt: number) =>
      planTrialReminder({
        now: at(TODAY),
        subscription: { ...trial, endsAt },
      })?.at;

    expect(getAt(at('2027-01-08', 3))).toBe(at('2027-01-05', 20));
    expect(getAt(at('2027-01-08', 23))).toBe(at('2027-01-06', 20));
  });

  it.each([
    ['a cancelled trial', { willRenew: false }],
    ['a paid plan', { isTrial: false }],
    ['an ended trial', { isActive: false }],
    ['a trial without an end', { endsAt: undefined }],
    ['a trial that ends tomorrow', { endsAt: at('2026-12-29', 15) }],
  ])('says nothing about %s', (_, changes) => {
    expect(
      planTrialReminder({
        now: at(TODAY),
        subscription: { ...trial, ...changes },
      }),
    ).toBeUndefined();
  });
});
