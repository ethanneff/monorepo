import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, render } from '@testing-library/react-native';
import { refreshAccess } from '@/access';
import { setClockOffset } from '@/clock';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { fakeNavigation } from '@/testing/fakeNavigation';
import { setStore, startOver } from '../testing';
import { useLapseQuestion } from '../useLapseQuestion';

const Asker = () => {
  useLapseQuestion();

  return null;
};

describe('useLapseQuestion', () => {
  beforeEach(startOver);

  afterEach(() => {
    setClockOffset(0);
    jest.useRealTimers();
  });

  it.each(['free', 'trial', 'plus', 'cancelled'] as const)(
    'asks nothing of someone who is %s',
    async (state) => {
      await setStore(state);
      await render(<Asker />);

      expect(fakeNavigation.navigate).not.toHaveBeenCalled();
    },
  );

  it.each(['expired', 'refunded'] as const)(
    'asks someone who is %s, once',
    async (state) => {
      await render(<Asker />);
      await act(() => setStore(state));

      expect(fakeNavigation.navigate).toHaveBeenCalledWith('Lapse', {
        wasTrial: false,
      });

      await act(() => {
        useStretch.getState().actions.showLapse();
      });
      await render(<Asker />);

      expect(fakeNavigation.navigate).toHaveBeenCalledTimes(1);
    },
  );

  it('says it again when a plan that was bought later ends too', async () => {
    const day = 24 * 60 * 60 * 1000;

    await setStore('expired');
    await render(<Asker />);
    await act(() => {
      useStretch.getState().actions.showLapse();
    });
    await act(() => setStore('plus'));
    setClockOffset(400 * day);
    await act(() => setStore('expired'));

    expect(fakeNavigation.navigate).toHaveBeenCalledTimes(2);
  });

  it('knows that a trial ended while another screen was open', async () => {
    await setStore('trial');
    await services.purchases.manage();
    setClockOffset(15 * 24 * 60 * 60 * 1000);
    await refreshAccess();
    await render(<Asker />);

    expect(fakeNavigation.navigate).toHaveBeenCalledWith('Lapse', {
      wasTrial: true,
    });
  });
});
