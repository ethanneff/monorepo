import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { selectDone } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { setTextSize } from '@/ui/testing';
import { goBack, openOnboarding, press, tap } from '../testing/tools';

const state = () => useStretch.getState();
const getStep = () => state().onboarding.step;
const getStarted = () =>
  Object.values(state().entries).map(({ challengeId }) => challengeId);

describe('going back in the first visit', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setTextSize(1);
    state().actions.removeAll();
    useStretch.setState({ settings: {} });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('gives an example that fits what is hard', async () => {
    useStretch.getState().actions.setChoices({
      ...state().choices,
      comfort: 1,
      hard: ['seeing'],
      interests: ['mindful'],
    });
    await openOnboarding('comfort');

    expect(screen.queryByText(/flashlight/u)).toBeNull();
    expect(screen.getByText('One you could get')).toBeTruthy();
  });

  it('starts with the version that fits what is hard', async () => {
    useStretch.getState().actions.setChoices({
      ...state().choices,
      hard: ['hearing'],
      interests: ['mindful'],
    });
    await openOnboarding('challenge');
    await press('Show me');

    expect(screen.queryByText(/quietest sound/u)).toBeNull();
    expect(screen.getByText('Done it')).toBeTruthy();
  });

  it('keeps the answers and the step when going back', async () => {
    await openOnboarding('interests');
    await tap('checkbox', /^Social/u);
    await press('Continue');
    await tap('radio', /^Curious/u);
    await goBack();

    expect(getStep()).toBe('interests');
    expect(
      screen.getByRole('checkbox', { checked: true, name: /^Social/u }),
    ).toBeTruthy();

    await press('Continue');

    expect(
      screen.getByRole('radio', { checked: true, name: /^Curious/u }),
    ).toBeTruthy();
  });

  it('goes back from the question to the challenge', async () => {
    await openOnboarding('challenge');
    await press('Show me');
    await press('Done it');
    await goBack();

    expect(screen.getByRole('button', { name: 'Done it' })).toBeTruthy();
    expect(getStep()).toBe('challenge');
  });

  it('keeps the answer of someone who reads the challenge again', async () => {
    await openOnboarding('challenge');
    await press('Show me');
    await press('Done it');
    await tap('radio', /^4 of 5/u);
    await goBack();

    expect(screen.queryByText('Did that minute feel longer?')).toBeNull();

    await press('Done it');

    expect(
      screen.getByRole('radio', { checked: true, name: /^4 of 5/u }),
    ).toBeTruthy();

    await press('Save this minute');

    expect(selectDone(state())).toMatchObject([{ longer: 4 }]);
  });

  it('keeps that answer after closing the app, or a step further back', async () => {
    await openOnboarding('challenge');
    await press('Show me');
    await press('Done it');
    await tap('radio', /^4 of 5/u);
    await goBack();
    await goBack();

    expect(getStep()).toBe('pace');

    await openOnboarding('challenge');

    expect(
      screen.getByRole('radio', { checked: true, name: /^4 of 5/u }),
    ).toBeTruthy();
  });

  it('asks again about another challenge', async () => {
    await openOnboarding('challenge');
    await press('Show me');
    await press('Done it');
    await tap('radio', /^4 of 5/u);
    await goBack();
    await press('Swap it for another');

    expect(getStarted()).toStrictEqual(['mindful-001']);

    await press('Done it');

    expect(screen.queryByRole('radio', { checked: true })).toBeNull();
  });
});
