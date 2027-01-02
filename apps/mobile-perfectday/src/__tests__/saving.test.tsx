import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { makeDisks } from '@shared/storage/testing';
import { screen } from '@testing-library/react-native';
import { shareAsync } from 'expo-sharing';
import { openSaved, toSaved } from '@/store/saved';
import { createDayStore, useDay } from '@/store/store';
import { openApp, press } from '@/testing/app';
import { MONDAY, startOver, travel } from '@/testing/time';
import { writeCopy } from '@/you/writeCopy';

const get = () => useDay.getState();

describe('keeping the days', () => {
  beforeEach(() => {
    startOver();
  });

  it('lists what an account lacks only once there is an account', () => {
    get().actions.tick('morning-water');

    expect(get().unsent).toStrictEqual({});

    get().actions.openAccount('ann');

    expect(Object.keys(get().unsent)).toContain(
      `ticks/${MONDAY} morning-water`,
    );

    get().actions.markSent(get().unsent);
    get().actions.tick('morning-curtains');

    expect(Object.keys(get().unsent)).toStrictEqual([
      `ticks/${MONDAY} morning-curtains`,
    ]);
  });

  it('says so when the phone can’t save', async () => {
    jest.spyOn(useDay, 'isSaved').mockReturnValue(false);
    await openApp();

    expect(
      screen.getByText('Your phone could not save this'),
    ).toBeOnTheScreen();
  });

  it('knows whether the last change is on the phone', () => {
    const disks = makeDisks();
    const store = createDayStore({
      openDisk: disks.open(),
      report: disks.report,
    });

    travel(MONDAY);
    store.getState().actions.begin('Ray');

    expect(store.isSaved()).toBe(true);
  });

  it('keeps what someone typed for a block that has not started', () => {
    const draft = {
      first: 'One song',
      name: 'Guitar',
      second: '',
      startsWhen: '',
      why: '',
    };

    get().actions.keepDraft(draft);

    expect(
      openSaved({ state: toSaved(get()), version: 1 }).state.draft,
    ).toStrictEqual(draft);

    get().actions.forget();

    expect(get().draft).toBeUndefined();
  });

  it('gives people a copy of all they wrote and did, in plain words', async () => {
    get().actions.editBlock('morning', { why: 'Calm' });
    get().actions.tick('morning-water');
    get().actions.editBlock('morning', {
      remindAt: { hour: 7, minute: 30 },
      why: 'Calm',
    });
    get().actions.setDays('morning', [0, 1, 2, 3, 4]);
    get().actions.choose(MONDAY, { blockId: 'morning', choice: 'keep' });
    get().actions.finishReview(MONDAY);
    await openApp();
    await press(/^You/u);
    await press('Get a copy of my days');

    expect(shareAsync).toHaveBeenCalledTimes(1);

    const message = writeCopy(get());

    expect(
      [
        'My friend: Sunny',
        'Days: Monday to Friday',
        'Your why: Calm',
        `${MONDAY}: Drink water`,
        'Brush your teeth (joins later)',
        'Reminder: 7:30 am',
        `Week of ${MONDAY}: Kept as it was`,
      ].filter((text) => !message.includes(text)),
    ).toStrictEqual([]);
  });

  it('asks the account for everything again when something was damaged', () => {
    get().actions.openAccount('ann');
    useDay.setState({ synced: { hasMet: true, revision: 9 } });

    const saved = { ...toSaved(get()), reviews: { bad: 1 } };
    const { isDamaged, state } = openSaved({ state: saved, version: 1 });

    expect([isDamaged, state.synced.revision]).toStrictEqual([true, 0]);
  });

  it('lets what the account has win over the fresh start of a new phone', () => {
    const { blocks, choices, profiles, reviews, steps, ticks } = get();
    const old = { ...profiles.me, petName: 'Ray', updatedAt: 1 };

    get().actions.openAccount('ann');
    get().actions.mergeRemote(
      { blocks, choices, profiles: { me: old }, reviews, steps, ticks },
      { isLast: true, revision: 1 },
    );

    expect(get().profiles.me.petName).toBe('Ray');
  });
});
