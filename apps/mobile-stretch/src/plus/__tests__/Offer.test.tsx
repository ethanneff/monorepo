import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { now } from '@/clock';
import { getDay } from '@/rules/days';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { standIn } from '@/testing/purchases';
import { LARGEST_TEXT, setTextSize } from '@/ui/testing';
import { openOffer, press, setStore, settle, startOver } from '../testing';

const track = jest.spyOn(services.analytics, 'track');
const packages = jest.spyOn(services.purchases, 'getPackages');

const TRY = 'Try 14 days free';

const never = <Value,>(): Promise<Value> =>
  new Promise(() => {
    // No answer ever comes.
  });

describe('the offer', () => {
  beforeEach(startOver);

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows yearly first, at its full price, with the trial and its end', async () => {
    await openOffer();

    expect(screen.getAllByRole('radio')[0]).toHaveProp('accessibilityState', {
      checked: true,
    });
    expect(screen.getByText('$39.99')).toBeTruthy();
    expect(
      screen.getByText(
        '14 days free, then $39.99 a year.\nRenews yearly until you cancel in iPhone Settings.',
      ),
    ).toBeTruthy();
    expect(screen.getByText('How the free days work')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  it('says what Oddquest+ opens before what it costs', async () => {
    await openOffer();

    const words = screen
      .getAllByText(/./u)
      .map(({ children }) => children.map(String).join(''));
    const price = words.indexOf('$39.99');

    for (const benefit of [
      'Up to three extra challenges a day',
      'Insights by kind and by month',
      'All three 30-day journeys',
      'All your memories, with search',
    ]) {
      expect(words.indexOf(benefit)).toBeLessThan(price);
    }

    expect(words.indexOf('How the free days work')).toBeGreaterThan(price);
  });

  it('drops the trial for the monthly plan', async () => {
    await openOffer();
    await fireEvent.press(screen.getAllByRole('radio')[1]);
    await settle();

    expect(screen.getByRole('button', { name: 'Subscribe' })).toBeTruthy();
    expect(screen.queryByText('How the free days work')).toBeNull();
    expect(
      screen.getByText(
        '$9.99 a month.\nRenews monthly until you cancel in iPhone Settings.',
      ),
    ).toBeTruthy();
  });

  it.each(['trialUsed', 'expired', 'refunded'] as const)(
    'never mentions a trial to someone who is %s',
    async (state) => {
      await setStore(state);
      await openOffer();

      expect(screen.getByRole('button', { name: 'Subscribe' })).toBeTruthy();
      expect(screen.queryByText(/days free|trial/iu)).toBeNull();
    },
  );

  it.each([1.35, LARGEST_TEXT])(
    'keeps the price by the button at %s times the text',
    async (size) => {
      setTextSize(size);
      await openOffer();

      expect(
        screen.getByText(
          '14 days free, then $39.99 every year until you cancel.',
        ),
      ).toBeTruthy();
      expect(
        screen.getByText('Renews yearly until you cancel in iPhone Settings.'),
      ).toBeTruthy();
    },
  );

  it('remembers that it was shown', async () => {
    await openOffer({ trigger: 'recap' });

    expect(useStretch.getState().offers).toMatchObject({
      lastShownOn: getDay(now()),
      recapShown: true,
    });
    expect(track).toHaveBeenCalledWith(
      'offer_viewed',
      expect.objectContaining({ trigger: 'recap' }),
    );
  });

  it('says it is waiting, then offers a retry and the free plan after 8 seconds', async () => {
    packages.mockReturnValueOnce(never());
    await openOffer();

    expect(screen.queryByText(/Getting the prices from/u)).toBeNull();

    await settle(1000);

    expect(screen.getByText(/Getting the prices from/u)).toBeTruthy();

    await settle(7000);

    expect(screen.getByText(/taking a while/u)).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Stay on the free plan' }),
    ).toBeTruthy();

    await press('Try again');

    expect(screen.getByRole('button', { name: TRY })).toBeTruthy();
  });

  it('shows the prices when a slow store answers after all', async () => {
    const answer = await standIn.getPackages();

    packages.mockReturnValueOnce(
      new Promise((resolve) => {
        setTimeout(() => {
          resolve(answer);
        }, 9000);
      }),
    );
    await openOffer();
    await settle(8000);

    expect(screen.getByText(/taking a while/u)).toBeTruthy();

    await settle(1000);

    expect(screen.getByText('$39.99')).toBeTruthy();
  });

  it('is calm when the store is offline', async () => {
    const capture = jest.spyOn(services.errors, 'capture');

    await setStore('offline');
    await openOffer();

    expect(capture).not.toHaveBeenCalled();

    expect(screen.getByText(/there are no prices to show/u)).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('is calm when the store has nothing to sell', async () => {
    packages.mockResolvedValueOnce([]);
    await openOffer();

    expect(screen.getByText(/there are no prices to show/u)).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('shows the store’s own price in another currency', async () => {
    packages.mockResolvedValueOnce([
      {
        amount: 44.99,
        currency: 'EUR',
        id: 'jahr',
        period: 'year',
        price: '44,99 €',
        title: '',
      },
    ]);
    await openOffer();

    expect(screen.getByText('44,99 €')).toBeTruthy();
    expect(screen.queryByText(/\$/u)).toBeNull();
  });
});
