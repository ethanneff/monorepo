import { beforeEach, describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import { useDay } from '@/store/store';
import { at, MONDAY, startOver } from '@/testing/time';
import { planReminders, planTrialEnd } from '../plan';

const get = () => useDay.getState();

describe('reminders', () => {
  beforeEach(() => {
    startOver();
  });

  it('say something else each day of a week', () => {
    get().actions.editBlock('morning', { remindAt: { hour: 9, minute: 0 } });

    const titles = planReminders(get(), at(MONDAY)).map(({ title }) => title);

    expect(new Set(titles.slice(0, 5)).size).toBe(5);
    expect(titles.every((title) => title.startsWith('Sunny'))).toBe(true);
  });

  it('come once a day for 14 days, and say what the pet needs', () => {
    get().actions.editBlock('morning', { remindAt: { hour: 9, minute: 0 } });

    const plan = planReminders(get(), at(MONDAY));

    expect(plan).toHaveLength(14);
    expect(plan[0]).toStrictEqual({
      at: at(MONDAY, 9),
      body: 'Morning: 2 small steps.',
      clock: { day: MONDAY, hour: 9, minute: 0 },
      id: `block:morning:${MONDAY}`,
      title: expect.stringContaining('Sunny'),
    });
  });

  it('don’t come for a block that is done, without a time, or paused', () => {
    expect(planReminders(get(), at(MONDAY))).toStrictEqual([]);

    get().actions.editBlock('morning', { remindAt: { hour: 9, minute: 0 } });
    get().actions.tickAll('morning');

    expect(planReminders(get(), at(MONDAY))[0].at).toBe(
      at(addDays(MONDAY, 1), 9),
    );

    get().actions.pauseBlock('morning', true);

    expect(planReminders(get(), at(MONDAY))).toStrictEqual([]);
  });

  it('never show what someone wrote, and fit on an iPhone', () => {
    for (const name of ['Marker A', 'Marker B', 'Marker C', 'Marker D', 'E']) {
      get().actions.addOwnBlock({
        name,
        remindAt: { hour: 9, minute: 0 },
        steps: ['Marker'],
        why: 'Marker',
      });
    }

    const plan = planReminders(get(), at(MONDAY));

    expect(JSON.stringify(plan)).not.toContain('Marker');
    expect(plan.length).toBeLessThanOrEqual(64);
  });

  it('come for a weekly block on its own days only', () => {
    get().actions.addLibraryBlock('get-stronger');
    get().actions.editBlock('get-stronger', {
      remindAt: { hour: 18, minute: 0 },
    });

    expect(planReminders(get(), at(MONDAY)).map((one) => one.at)).toStrictEqual(
      [0, 3, 7, 10].map((count) => at(addDays(MONDAY, count), 18)),
    );
  });

  it('come once before a free time is paid for, and not once it was cancelled', () => {
    const subscription = {
      endsAt: at(addDays(MONDAY, 28)),
      isActive: true,
      isTrial: true,
      willRenew: true,
    };
    const plan = (change: Partial<typeof subscription>) =>
      planTrialEnd(
        {
          ...get(),
          plus: { checkedAt: 0, subscription: { ...subscription, ...change } },
        },
        at(MONDAY),
      ).map((one) => one.at);

    expect(plan({})).toStrictEqual([at(addDays(MONDAY, 26), 10)]);
    expect(plan({ willRenew: false })).toStrictEqual([]);
    expect(plan({ isTrial: false })).toStrictEqual([]);
  });

  it('after midnight belong to the evening before', () => {
    get().actions.addLibraryBlock('night');
    get().actions.editBlock('night', { remindAt: { hour: 1, minute: 0 } });

    expect(planReminders(get(), at(MONDAY))[0].at).toBe(
      at(addDays(MONDAY, 1), 1),
    );
  });
});
