import { beforeEach, describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import { screen } from '@testing-library/react-native';
import { getDoneDays } from '@/rules/blocks';
import { useDay } from '@/store/store';
import { openApp, press, tick } from '@/testing/app';
import { finishOn, MONDAY, startOver, travel } from '@/testing/time';

const day = (count: number): string => addDays(MONDAY, count);
const get = () => useDay.getState();

describe('progress', () => {
  beforeEach(() => {
    startOver();
  });

  it('shows the weeks in a row, and what each day was', async () => {
    finishOn([0, 1, 2, 3, 4, 7, 8]);
    travel(day(9));
    await openApp();
    await press(/^Progress/u);

    expect(screen.getByText('A good week')).toBeOnTheScreen();
    expect(screen.getByLabelText('January 11, good day')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'January 9, spare day' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByLabelText('January 15, still to come'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Later weeks' })).toBeDisabled();
  });

  it('opens an old day to look at, and not to change', async () => {
    finishOn([0]);
    travel(day(8));
    await openApp();
    await press(/^Progress/u);
    await press('January 4, good day');

    expect(
      screen.getByRole('checkbox', { name: 'Drink water' }),
    ).toBeDisabled();
  });

  it('lets someone tick what they forgot yesterday', async () => {
    travel(day(1));
    await openApp();
    await press(/^My day/u);
    await press('Tick something for yesterday');
    await tick('Open the curtains');
    await tick('Drink water');
    await press('Done');

    expect(getDoneDays(get())).toStrictEqual([MONDAY]);
    expect(
      screen.queryByRole('button', { name: 'Tick something for yesterday' }),
    ).toBeNull();
  });

  it('shows which step of a block is left out', async () => {
    get().actions.startStep('morning-teeth');

    for (const count of [0, 1, 2]) {
      travel(day(count));
      get().actions.tick('morning-curtains');
      get().actions.tick('morning-water');
    }

    await openApp();
    await press(/^Progress/u);
    await press(/^Morning, done 3 of 3/u);

    expect(screen.getByLabelText('Brush your teeth, 0 of 3')).toBeOnTheScreen();
  });

  it('lists what past reviews changed', async () => {
    finishOn([0, 1, 2, 3, 4, 5]);
    travel(day(6), 18);
    get().actions.choose(MONDAY, {
      blockId: 'morning',
      choice: 'add_step',
      stepId: 'morning-teeth',
    });
    get().actions.finishReview(MONDAY);
    await openApp();
    await press(/^Progress/u);

    expect(screen.getByText('Added “Brush your teeth”')).toBeOnTheScreen();
  });
});

describe('a special day', () => {
  beforeEach(() => {
    startOver();
  });

  it('is the seventh good day, with the first week beside this one', async () => {
    finishOn([0, 1, 2, 3, 4, 5]);
    travel(day(7));
    await openApp();
    await press('I did all of them');
    await press('Finish Morning');

    expect(screen.getByText('7 good days')).toBeOnTheScreen();
    expect(screen.getByText('Then and now')).toBeOnTheScreen();
  });

  it('is the first day back, which counts twice', async () => {
    finishOn([0]);
    travel(day(9));
    await openApp();
    await press('Do all of Morning');
    await press('I did all of them');
    await press('Finish Morning');

    expect(screen.getByText('Good to have you back')).toBeOnTheScreen();
    expect(screen.getByText('Sunny reached level 2')).toBeOnTheScreen();
  });
});
