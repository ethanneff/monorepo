import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { getChallenge } from '@/challenges/library';
import { now } from '@/clock';
import { getDay } from '@/rules/days';
import { selectExtras, selectToday } from '@/store/selectors';
import { useStretch } from '@/store/store';
import {
  openScreens,
  press,
  pressRadio,
  setStore,
  startOver,
} from '../testing';

const START = 'Take this one';

const openExtras = () => openScreens([{ name: 'Tabs' }, { name: 'Extras' }]);

const getStarted = () => selectExtras(useStretch.getState(), getDay(now()));

const getChosen = () =>
  getStarted().map(({ challengeId }) => getChallenge(challengeId));

describe('extra challenges', () => {
  beforeEach(startOver);

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows a free person what they are, and opens the offer', async () => {
    const { getRoute } = await openExtras();

    expect(screen.queryByRole('radio')).toBeNull();

    await press('See Stretch+');

    expect(getRoute()).toMatchObject({
      name: 'Offer',
      params: { feature: 'extras', trigger: 'feature' },
    });
    expect(getStarted()).toHaveLength(0);
  });

  it('starts the chosen one and opens it', async () => {
    await setStore('plus');

    const { getRoute } = await openExtras();

    await press(START);

    const [entry] = getStarted();

    expect(getRoute()).toMatchObject({
      name: 'Challenge',
      params: { entryId: entry.id },
    });
    expect(
      selectToday(useStretch.getState(), getDay(now())),
    ).not.toHaveProperty('challengeId', entry.challengeId);
  });

  it('keeps to the kind and the time someone picked', async () => {
    await setStore('plus');
    await openExtras();
    await pressRadio('Reflective');
    await pressRadio('5 min');
    await press(START);

    const [challenge] = getChosen();

    expect(challenge?.category).toBe('reflective');
    expect(challenge?.minutes).toBeLessThanOrEqual(5);
  });

  it('stops kindly after three, and keeps the way to them', async () => {
    await setStore('plus');

    const { getRoute, goBack } = await openExtras();

    await press(START);
    await goBack();

    expect(screen.getByText('You can take 2 more today.')).toBeTruthy();

    await press(START);
    await goBack();
    await press(START);
    await goBack();

    expect(screen.getByText('That’s plenty for one day')).toBeTruthy();
    expect(screen.queryByRole('button', { name: START })).toBeNull();

    await press(`${getChosen()[0]?.text}, Waiting for you`);

    expect(getRoute()).toMatchObject({
      name: 'Challenge',
      params: { entryId: getStarted()[0].id },
    });
  });
});
