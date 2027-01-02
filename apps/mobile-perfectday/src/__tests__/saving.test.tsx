import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { makeDisks } from '@shared/storage/testing';
import { screen } from '@testing-library/react-native';
import { Share } from 'react-native';
import { openSaved, toSaved } from '@/store/saved';
import { createDayStore, useDay } from '@/store/store';
import { openApp, press } from '@/testing/app';
import { MONDAY, startOver, travel } from '@/testing/time';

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
    const share = jest.spyOn(Share, 'share').mockResolvedValue({
      action: 'sharedAction',
      activityType: undefined,
    });

    get().actions.editBlock('morning', { why: 'Calm' });
    get().actions.tick('morning-water');
    get().actions.editBlock('morning', {
      remindAt: { hour: 7, minute: 30 },
      why: 'Calm',
    });
    get().actions.choose(MONDAY, { blockId: 'morning', choice: 'keep' });
    get().actions.finishReview(MONDAY);
    await openApp();
    await press(/^You/u);
    await press('Get a copy of my days');

    const { message = '' } = share.mock.calls[0][0] as { message?: string };

    expect(
      [
        'Morning',
        'Your why: Calm',
        `${MONDAY}: Drink water`,
        'Brush your teeth (joins later)',
        'Reminder: 7:30 am',
        `Week of ${MONDAY}: Kept as it was`,
      ].filter((text) => !message.includes(text)),
    ).toStrictEqual([]);
  });
});
