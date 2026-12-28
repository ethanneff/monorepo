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
import { selectLapseShown } from '@/store/selectors';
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

const STAY = 'Carry on with the free plan';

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
    expect(screen.getByText(/All 25 of your memories/u)).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(5);
  });

  it('never opens with a button that does nothing', async () => {
    const { getPath } = await openLapse();

    expect(screen.queryByRole('button', { name: 'Answer' })).toBeNull();

    await pressRadio('It costs too much');

    expect(screen.getByRole('button', { name: 'Answer' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: STAY })).toBeNull();
    expect(getPath()).toStrictEqual(['Tabs', 'Lapse']);
  });

  it('shows the way back without an answer', async () => {
    const { getRoute } = await openLapse();

    await press('See Stretch+ again');

    expect(getRoute()).toMatchObject({ name: 'Offer' });
  });

  it('keeps the answer, thanks, and shows the way back', async () => {
    const { getRoute } = await openLapse();

    await pressRadio('It costs too much');
    await press('Answer');

    expect(useStretch.getState()).toMatchObject({
      lapse: 'price',
    });
    expect(track).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('radio')).toBeNull();

    await press('See Stretch+ again');

    expect(getRoute()).toMatchObject({
      name: 'Offer',
      params: { trigger: 'feature' },
    });
  });

  it.each([STAY, 'Close'])('asks only once after %s', async (name) => {
    const { getPath } = await openLapse();

    await press(name);

    expect(getPath()).toStrictEqual(['Tabs']);
    expect(track).not.toHaveBeenCalled();
    expect(selectLapseShown(useStretch.getState())).toBe(true);
    expect(useStretch.getState().lapse).toBeUndefined();
  });

  it('does not ask again', async () => {
    useStretch.getState().actions.showLapse();
    await openLapse();

    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.getByRole('button', { name: STAY })).toBeTruthy();
  });

  it('has nothing to say to someone whose plan is on', async () => {
    await setStore('plus');

    const { getPath } = await openLapse();

    expect(getPath()).toStrictEqual(['Tabs']);
  });

  it('reads differently after a trial', async () => {
    await openScreens([
      { name: 'Tabs' },
      { name: 'Lapse', params: { wasTrial: true } },
    ]);

    expect(screen.getByText('Your free trial has ended')).toBeTruthy();
    expect(screen.getByText(/You haven’t paid anything/u)).toBeTruthy();
  });

  it('never pushes', () => {
    const words = JSON.stringify([
      getLapseCopy({ memories: 5, wasTrial: true }),
      getLapseCopy({ memories: 0, wasTrial: false }),
      reasons,
    ]);

    expect(words).not.toMatch(/hurry|last chance|lose|lost|miss|sorry/iu);
  });
});
