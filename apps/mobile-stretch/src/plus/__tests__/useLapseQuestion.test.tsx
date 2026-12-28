import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, render } from '@testing-library/react-native';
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

      expect(fakeNavigation.navigate).toHaveBeenCalledWith('Lapse');

      await act(() => {
        useStretch.getState().actions.answerLapse(undefined);
      });
      await render(<Asker />);

      expect(fakeNavigation.navigate).toHaveBeenCalledTimes(1);
    },
  );
});
