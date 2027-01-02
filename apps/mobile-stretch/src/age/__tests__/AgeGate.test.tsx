import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { setClockOffset } from '@shared/time';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AppState, Linking, Platform } from 'react-native';
import { services } from '@/services';
import { Words } from '@/ui/Words';
import { forgetAge, useAge } from '../age';
import { AgeGate } from '../AgeGate';
import { askStore } from '../askStore';
import { type AgeAnswer } from '../types';

jest.mock('../askStore', () => ({ askStore: jest.fn() }));

const DAY = 24 * 60 * 60 * 1000;
const ask = jest.mocked(askStore);
const front = jest.spyOn(AppState, 'addEventListener');

const open = async (...answers: AgeAnswer[]) => {
  for (const answer of answers) {
    ask.mockResolvedValueOnce(answer);
  }

  await render(
    <AgeGate>
      <Words title="The app" />
    </AgeGate>,
  );
  await act(async () => {
    await Promise.resolve();
  });
};

const comeBack = async () => {
  await act(async () => {
    for (const [, listener] of front.mock.calls) {
      listener('active');
    }

    await Promise.resolve();
  });
};

describe('the age check', () => {
  beforeEach(() => {
    ask.mockReset();
    front.mockClear();
    forgetAge();
    setClockOffset(0);
    useAge.setState({ answer: undefined, isAsking: false });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each<AgeAnswer>(['adult', 'notNeeded', 'unknown'])(
    'opens the app when the answer is %s',
    async (answer) => {
      await open(answer);

      expect(screen.getByText('The app')).toBeTruthy();
    },
  );

  it('shows the app while the store takes its time', async () => {
    ask.mockReturnValue(
      new Promise(() => {
        // No answer ever comes.
      }),
    );
    await open();

    expect(screen.getByText('The app')).toBeTruthy();
  });

  it('closes the app for someone under 18, and opens it once corrected', async () => {
    await open('minor', 'minor', 'adult');

    expect(screen.queryByText('The app')).toBeNull();
    expect(screen.getByText('Oddquest is for adults')).toBeTruthy();

    await fireEvent.press(screen.getByText('Check again'));

    expect(screen.getByText(/Nothing has changed yet/u)).toBeTruthy();

    await fireEvent.press(screen.getByText('Check again'));

    expect(screen.getByText('The app')).toBeTruthy();
  });

  it('does not let someone in because the store stopped answering', async () => {
    await open('minor', 'unknown');
    await fireEvent.press(screen.getByText('Check again'));

    expect(screen.getByText('Oddquest is for adults')).toBeTruthy();
  });

  it('sends someone Google does not know yet there, and asks when they return', async () => {
    const link = jest.spyOn(Linking, 'openURL').mockResolvedValue();

    jest.replaceProperty(Platform, 'OS', 'android');
    await open('unverified', 'adult');
    await fireEvent.press(screen.getByText('Open Google Play'));

    expect(link).toHaveBeenCalledWith(expect.stringMatching(/^market:/u));

    await comeBack();

    expect(screen.getByText('The app')).toBeTruthy();
  });

  it('says so when Google Play does not open', async () => {
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('No app'));
    jest.replaceProperty(Platform, 'OS', 'android');
    await open('unverified');
    await fireEvent.press(screen.getByText('Open Google Play'));

    expect(screen.getByText(/Open it yourself, then come back/u)).toBeTruthy();
  });

  it('asks an adult again after a year, not at every start', async () => {
    await open('adult');
    await open('adult');

    expect(ask).toHaveBeenCalledTimes(1);

    setClockOffset(366 * DAY);
    await open('adult');

    expect(ask).toHaveBeenCalledTimes(2);
  });

  it('does not ask again each time the app comes to the front', async () => {
    await open('notNeeded');
    await comeBack();

    expect(ask).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['ERR_AGE_RANGE_USER_DECLINED', 0],
    ['-3', 0],
    ['-10', 1],
  ])('opens the app after %s, and reports %d', async (code, reports) => {
    const capture = jest
      .spyOn(services.errors, 'capture')
      .mockReturnValue(undefined);

    ask.mockRejectedValue(Object.assign(new Error('No'), { code }));
    await open();

    expect(screen.getByText('The app')).toBeTruthy();
    expect(capture).toHaveBeenCalledTimes(reports);
  });
});
