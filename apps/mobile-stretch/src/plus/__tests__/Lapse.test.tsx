import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { setClockOffset } from '@shared/time';
import { render, screen } from '@testing-library/react-native';
import { refreshAccess } from '@/access';
import { services } from '@/services';
import { selectLapseShown } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { runScenario } from '@/testing/scenarios';
import { CardNotice } from '../CardNotice';
import { getKept, getLapseCopy, reasons } from '../lapseCopy';
import {
  openOffer,
  openScreens,
  press,
  pressRadio,
  setStore,
  startOver,
} from '../testing';

const track = jest.spyOn(services.analytics, 'track');

const DAY = 24 * 60 * 60 * 1000;
const STAY = 'Carry on with the free plan';

const openLapse = () => openScreens([{ name: 'Tabs' }, { name: 'Lapse' }]);

describe('lapse', () => {
  beforeEach(async () => {
    await startOver();
    await runScenario('day30', { store: 'expired' });
  });

  afterEach(() => {
    setClockOffset(0);
    jest.useRealTimers();
  });

  it('says what stays, and asks why with five answers', async () => {
    await openLapse();

    expect(screen.getByText('Your Oddquest+ plan has ended')).toBeTruthy();
    expect(screen.getByText(/All 25 of your memories/u)).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(5);
  });

  it('thanks for an answer at once, and keeps the same way on', async () => {
    const { getPath } = await openLapse();

    await pressRadio('I didn’t use it enough');
    await pressRadio('It costs too much');

    expect(screen.getByText('Thank you for telling us.')).toBeTruthy();
    expect(useStretch.getState().lapse).toBe('price');
    expect(track).not.toHaveBeenCalled();

    await press(STAY);

    expect(getPath()).toStrictEqual(['Tabs']);
    expect(track.mock.calls).toStrictEqual([
      ['lapse_answered', expect.objectContaining({ reason: 'price' })],
    ]);
  });

  it('shows the way back without an answer', async () => {
    const { getRoute } = await openLapse();

    await press('See Oddquest+ again');

    expect(getRoute()).toMatchObject({ name: 'Offer' });
  });

  it('counts an answer once, also when the offer opens after it', async () => {
    const { goBack } = await openLapse();

    await pressRadio('It costs too much');
    await press('See Oddquest+ again');
    await goBack();
    await press(STAY);

    expect(
      track.mock.calls.filter(([name]) => name === 'lapse_answered'),
    ).toHaveLength(1);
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
    await setStore('trial');
    await services.purchases.manage();
    setClockOffset(15 * DAY);
    await refreshAccess();
    await openLapse();

    expect(screen.getByText('Your free trial has ended')).toBeTruthy();
    expect(screen.getByText(/You haven’t paid anything/u)).toBeTruthy();
  });

  it('says that a refund came through', async () => {
    await setStore('refunded');
    await openLapse();

    expect(screen.getByText('Your Oddquest+ plan was refunded')).toBeTruthy();
    expect(
      screen.getByText(/The App Store gave your money back/u),
    ).toBeTruthy();
  });

  it('never pushes', () => {
    const words = JSON.stringify([
      getLapseCopy({ kind: 'plan' }),
      getLapseCopy({ kind: 'refund' }),
      getLapseCopy({ kind: 'trial' }),
      getKept(5),
      reasons,
    ]);

    expect(words).not.toMatch(/hurry|last chance|lose|lost|miss|sorry/iu);
  });
});

describe('a payment that failed', () => {
  beforeEach(async () => {
    await startOver();
    await runScenario('day30', { store: 'hold' });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('is not taken for leaving, and promises nothing untrue', async () => {
    await openLapse();

    expect(screen.getByText('Your payment didn’t go through')).toBeTruthy();
    expect(screen.getByText(/may try your card again/u)).toBeTruthy();
    expect(screen.getByText(/Cancel in iPhone Settings/u)).toBeTruthy();
    expect(screen.queryByText(/nothing will be charged/u)).toBeNull();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('opens the page for the card, and is over once it works', async () => {
    const manage = jest.spyOn(services.purchases, 'manage');
    const { getPath } = await openLapse();

    await press('Update your card');

    expect(manage).toHaveBeenCalledWith('payment');
    expect(getPath()).toStrictEqual(['Tabs']);
  });

  it('says where the card is when that page does not open', async () => {
    jest
      .spyOn(services.purchases, 'manage')
      .mockRejectedValueOnce(new Error('no'));
    await openLapse();
    await press('Update your card');

    expect(
      screen.getByText(/You can change it in iPhone Settings/u),
    ).toBeTruthy();
  });

  it('comes instead of an offer that could cost twice', async () => {
    await openOffer();

    expect(screen.getByText('Your payment didn’t go through')).toBeTruthy();
    expect(screen.queryByText('$39.99')).toBeNull();
    expect(track).not.toHaveBeenCalledWith('offer_viewed', expect.anything());
  });

  it('says so while Oddquest+ is still on, and only then', async () => {
    const { rerender } = await render(<CardNotice />);

    expect(screen.queryByText(/didn’t go through/u)).toBeNull();

    await setStore('grace');
    await rerender(<CardNotice />);

    expect(screen.getByText(/It stays on for now/u)).toBeTruthy();

    await press('Update your card');

    expect(screen.queryByText(/didn’t go through/u)).toBeNull();
  });
});
