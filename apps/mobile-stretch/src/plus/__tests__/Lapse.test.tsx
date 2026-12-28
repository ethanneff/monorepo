import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { runScenario } from '@/testing/scenarios';
import { getLapseCopy, reasons } from '../lapseCopy';
import {
  openScreens,
  press,
  pressRadio,
  setStore,
  startOver,
} from '../testing';

const track = jest.spyOn(services.analytics, 'track');

const openLapse = () => openScreens([{ name: 'Tabs' }, { name: 'Lapse' }]);

describe('lapse', () => {
  beforeEach(async () => {
    await startOver();
    await runScenario('day30', { store: 'expired' });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('says what stays, and asks why with five answers', async () => {
    await openLapse();

    expect(screen.getByText('Your Stretch+ plan has ended')).toBeTruthy();
    expect(screen.getByText(/All 25 of your memories/v)).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    expect(screen.getByRole('button', { name: 'Answer' })).toBeDisabled();
  });

  it('keeps the answer, thanks, and shows the way back', async () => {
    const { getRoute } = await openLapse();

    await pressRadio('It costs too much');
    await press('Answer');

    expect(useStretch.getState()).toMatchObject({
      lapse: 'price',
      offers: { lapseAsked: true },
    });
    expect(track).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('radio')).toBeNull();

    await press('See Stretch+ again');

    expect(getRoute()).toMatchObject({
      name: 'Offer',
      params: { trigger: 'feature' },
    });
  });

  it.each(['Skip', 'Close'])('asks only once after %s', async (name) => {
    const { getPath } = await openLapse();

    await press(name);

    expect(getPath()).toStrictEqual(['Tabs']);
    expect(track).not.toHaveBeenCalled();
    expect(useStretch.getState().offers.lapseAsked).toBe(true);
    expect(useStretch.getState().lapse).toBeUndefined();
  });

  it('does not ask again', async () => {
    useStretch.getState().actions.answerLapse('price');
    await openLapse();

    expect(screen.queryByRole('radio')).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Carry on with the free plan' }),
    ).toBeTruthy();
  });

  it('has nothing to say to someone whose plan is on', async () => {
    await setStore('plus');

    const { getPath } = await openLapse();

    expect(getPath()).toStrictEqual(['Tabs']);
  });

  it('reads differently after a trial', () => {
    const trial = getLapseCopy({ wasTrial: true }, 5);
    const plan = getLapseCopy({ endedOn: '2026-12-27', wasTrial: false }, 5);

    expect(trial.title).toBe('Your free trial has ended');
    expect(trial.lead).toContain('You haven’t paid anything');
    expect(plan.lead).toContain('December 27');
  });

  it('never pushes', () => {
    const words = JSON.stringify([
      getLapseCopy({ wasTrial: true }, 5),
      getLapseCopy(undefined, 0),
      reasons,
    ]);

    expect(words).not.toMatch(/hurry|last chance|lose|lost|miss|sorry/iv);
  });
});
