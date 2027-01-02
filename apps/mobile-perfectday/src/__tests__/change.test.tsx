import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { addDays } from '@shared/time';
import { screen } from '@testing-library/react-native';
// eslint-disable-next-line no-restricted-imports -- the phone's own box
import { Alert } from 'react-native';
import { describeStep } from '@/library/texts';
import { useDay } from '@/store/store';
import { openApp, press, type } from '@/testing/app';
import { MONDAY, startOver, travel } from '@/testing/time';

const get = () => useDay.getState();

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
    await press('Done');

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
    travel(addDays(MONDAY, 6), 18);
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
