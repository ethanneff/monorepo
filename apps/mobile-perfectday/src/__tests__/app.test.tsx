import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { addDays } from '@shared/time';
import { act, screen } from '@testing-library/react-native';
// eslint-disable-next-line no-restricted-imports -- the phone's own box
import { Alert } from 'react-native';
import { describeStep } from '@/library/texts';
import { getDoneDays, getSteps } from '@/rules/blocks';
import { useDay } from '@/store/store';
import { openApp, press, tick, type } from '@/testing/app';
import { finishOn, MONDAY, startOver, travel } from '@/testing/time';

const get = () => useDay.getState();
const day = (count: number): string => addDays(MONDAY, count);

describe('the first morning', () => {
  beforeEach(() => {
    get().actions.forget();
    travel(MONDAY);
  });

  it('goes from a name to a finished block with two taps and two ticks', async () => {
    await openApp();
    await type('Your friend’s name', 'Ray');
    await press('Start with Morning');

    expect(screen.getAllByRole('checkbox')).toHaveLength(2);

    await tick('Open the curtains');

    expect(screen.getByText('Ray feels better')).toBeOnTheScreen();

    await tick('Drink water');

    expect(screen.getByText('Ray feels great')).toBeOnTheScreen();

    await press('Finish Morning');

    expect(screen.getByText('Morning is done')).toBeOnTheScreen();
    expect(getDoneDays(get())).toStrictEqual([MONDAY]);
  });

  it('can start with the evening instead', async () => {
    await openApp();
    await press('Start with Night bathroom instead');
    await press('Start with Night bathroom');

    expect(Object.keys(get().blocks)).toStrictEqual(['night']);
    expect(
      screen.getByRole('checkbox', { name: /Brush your teeth/u }),
    ).toBeOnTheScreen();
  });

  it('proposes the evening to someone who begins after work', async () => {
    travel(MONDAY, 18);
    await openApp();
    await press('Start with Night bathroom');

    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
  });

  it('offers a reminder to someone who is not ready to begin', async () => {
    await openApp();
    await press('Start with Morning');
    await press('Remind me at 7:30 am');

    expect(get().blocks.morning.remindAt).toStrictEqual({
      hour: 7,
      minute: 30,
    });

    await press('Turn this reminder off');

    expect(get().blocks.morning.remindAt).toBeUndefined();
  });

  it('makes room for a backup that arrives while it is open', async () => {
    startOver();
    get().actions.tick('morning-water');

    const { blocks, choices, profiles, reviews, steps, ticks } = get();

    get().actions.forget();
    await openApp();
    await act(() => {
      get().actions.mergeRemote(
        { blocks, choices, profiles, reviews, steps, ticks },
        { isLast: true, revision: 1 },
      );
    });

    await expect(
      screen.findByText('Sunny feels better'),
    ).resolves.toBeOnTheScreen();
  });
});

describe('every other day', () => {
  beforeEach(() => {
    startOver();
  });

  it('opens where the app was closed, with the ticks there', async () => {
    get().actions.tick('morning-curtains');
    await openApp();

    expect(
      screen.getByRole('checkbox', { name: 'Open the curtains' }),
    ).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Drink water' }),
    ).not.toBeChecked();
  });

  it('says what the pet looks like to someone who can’t see it', async () => {
    await openApp();

    expect(
      screen.getByRole('image', {
        name: 'Sunny, a little sun at level 1, looks up at you and needs something',
      }),
    ).toBeOnTheScreen();
  });

  it('shows why a step is there, with its evidence', async () => {
    await openApp();
    await press('Why Open the curtains');

    expect(screen.getByText('Early evidence')).toBeOnTheScreen();
    expect(
      screen.getByRole('link', { name: 'Read the source' }),
    ).toBeOnTheScreen();
  });

  it('offers one step after three weeks away, and lists nothing missed', async () => {
    finishOn([0]);
    travel(day(21));
    await openApp();

    expect(screen.getByText('Welcome back')).toBeOnTheScreen();
    expect(screen.getByText('Still 1')).toBeOnTheScreen();
    expect(screen.queryByText(/miss/iu)).toBeNull();

    await tick('Open the curtains');

    expect(screen.getByText('Sunny feels better')).toBeOnTheScreen();
  });

  it('shows one step at a time once a block has six', async () => {
    for (const id of ['teeth', 'face', 'sunscreen']) {
      get().actions.startStep(`morning-${id}`);
    }

    get().actions.addOwnStep('morning', { name: 'Sing' });
    await openApp();
    await press('Done: Open the curtains');

    expect(
      screen.getByRole('button', { name: 'Done: Drink water' }),
    ).toBeOnTheScreen();

    await press('I did all of them');

    expect(getDoneDays(get())).toStrictEqual([MONDAY]);
  });

  it('works without the pet', async () => {
    get().actions.editPet({ hasPet: false });
    await openApp();

    expect(screen.queryByRole('image')).toBeNull();
    expect(screen.getByText('Monday')).toBeOnTheScreen();
  });
});

describe('building up', () => {
  beforeEach(() => {
    startOver();
  });

  it('opens the next block after ten good days, with two steps', async () => {
    finishOn([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    get().actions.finishReview(MONDAY);
    await openApp();
    await press(/Ready for one more block/u);
    await press('See its first steps');
    await press('I already do this: Moisturize');
    await press('Start with 3 steps');

    expect(getSteps(get(), 'night').map(({ id }) => id)).toStrictEqual([
      'night-teeth',
      'night-floss',
      'night-moisturize',
    ]);
  });

  it('makes a block of one’s own', async () => {
    finishOn([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    get().actions.finishReview(MONDAY);
    await openApp();
    await press(/Ready for one more block/u);
    await press('Make my own block');

    expect(
      screen.getByRole('button', { name: 'Start this block' }),
    ).toBeDisabled();

    await type('Name', 'Guitar');
    await type('First step', 'Play one song');
    await press('Start this block');

    const names = Object.values(get().blocks).map(({ name }) => name);

    expect(names).toContain('Guitar');
  });

  it('adds a step through the review, and finishes it', async () => {
    finishOn([0, 1, 2, 3, 4, 5]);
    travel(day(6), 18);
    await openApp();
    await press(/Your week is ready/u);
    await press(/Ready for one more step: Brush your teeth/u);
    await press('Add this step');
    await press('Finish this week');

    expect(getSteps(get(), 'morning')).toHaveLength(3);
    expect(get().reviews[MONDAY].finishedAt).toBeDefined();
  });
});

describe('changing a block', () => {
  beforeEach(() => {
    startOver();
  });

  it('keeps what was typed when someone only goes back', async () => {
    await openApp();
    await press(/^My day/u);
    await press(/^Morning/u);
    await press('Change this block');
    await type('Your why', 'Calm');
    await press('Done');

    expect(get().blocks.morning.why).toBe('Calm');
  });

  it('asks before it takes out a step, and forgets a reason that no longer fits', async () => {
    const ask = jest.spyOn(Alert, 'alert').mockReturnValue();

    await openApp();
    await press(/^My day/u);
    await press(/^Morning/u);
    await press('Change this block');
    await press('Change Open the curtains');
    await type('What to do', 'Drink coffee');
    await press('Save');

    expect(describeStep(get().steps['morning-curtains'])).toStrictEqual({
      name: 'Drink coffee',
    });

    await press('Change Drink water');
    await press('Take this step out');

    expect(ask).toHaveBeenCalledTimes(1);
    expect(get().steps['morning-water'].state).toBe('active');
  });
});

describe('the weekly review', () => {
  it('is over after one change, and says how the other blocks went', async () => {
    startOver();
    get().actions.addOwnBlock({ name: 'Guitar', steps: ['One song'] });
    travel(day(6), 18);
    get().actions.tick('morning-water');
    await openApp();
    await press(/Your week is ready/u);
    await press(/^Guitar/u);
    await press('Use this change');

    expect(screen.queryByRole('button', { name: /^Morning/u })).toBeNull();
    expect(screen.getAllByText('0 of 7 days')).toHaveLength(2);
  });
});

describe('deleting everything', () => {
  it('ends at the first visit, with nothing left', async () => {
    startOver();
    await openApp();
    await press(/^You/u);
    await press('Delete everything');
    await press('Delete everything');

    await expect(
      screen.findByText('A good day starts small'),
    ).resolves.toBeOnTheScreen();
    expect(get().blocks).toStrictEqual({});
  });
});
