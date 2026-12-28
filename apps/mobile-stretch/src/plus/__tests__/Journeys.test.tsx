import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { getAccess } from '@/access';
import { journeys } from '@/challenges/journeys';
import { now, setClockOffset } from '@/clock';
import { addDays, getDay } from '@/rules/days';
import { makeEntry } from '@/rules/testing';
import { selectToday } from '@/store/selectors';
import { useStretch } from '@/store/store';
import {
  openScreens,
  press,
  pressRadio,
  setStore,
  startOver,
} from '../testing';

const DAY = 24 * 60 * 60 * 1000;

const actions = () => useStretch.getState().actions;

const openJourneys = () =>
  openScreens([{ name: 'Tabs' }, { name: 'Journeys' }]);

/** Does today's challenge, then goes to the next day. */
const doDays = (count: number): void => {
  for (let day = 1; day <= count; day += 1) {
    actions().finish(actions().openToday(getAccess().isPlus).id, {});
    setClockOffset(day * DAY);
  }
};

describe('journeys', () => {
  beforeEach(startOver);

  afterEach(() => {
    setClockOffset(0);
    jest.useRealTimers();
  });

  it('gives a free person the first three days, and says so before', async () => {
    const { getPath, getRoute } = await openJourneys();

    expect(screen.getByText(/you get the first three days/u)).toBeTruthy();

    await press('Start the free three days');

    expect(screen.getByText('0 of 30 days done')).toBeTruthy();
    expect(screen.getByText('Day 1 is today’s challenge.')).toBeTruthy();

    await press('Go to today’s challenge');

    expect(getPath()).toStrictEqual(['Tabs']);
    expect(getRoute()).toMatchObject({ params: { screen: 'Today' } });
  });

  it('pauses after them, and opens the offer', async () => {
    actions().startJourney('courage', false);
    doDays(3);

    const { getRoute } = await openJourneys();

    expect(screen.getByText('3 of 30 days done')).toBeTruthy();
    expect(screen.getByText(/Day 4 waits here/u)).toBeTruthy();

    await press('See Stretch+');

    expect(getRoute()).toMatchObject({
      name: 'Offer',
      params: { feature: 'journeys', trigger: 'feature' },
    });
  });

  it('goes on where it stopped with Stretch+', async () => {
    actions().startJourney('courage', false);
    doDays(3);
    await setStore('plus');
    await openJourneys();

    expect(screen.getByText('Day 4 is today’s challenge.')).toBeTruthy();
  });

  it('says what switching costs before someone does it', async () => {
    await setStore('plus');
    actions().startJourney('courage', true);
    doDays(1);
    await openJourneys();
    await pressRadio('30 Days of Play');

    expect(useStretch.getState().journey?.id).toBe('courage');
    expect(
      screen.getByText(/Switching starts 30 Days of Courage over/u),
    ).toBeTruthy();

    await press('Switch to this journey');

    expect(useStretch.getState().journey?.id).toBe('play');
  });

  it('counts the days changed for what someone left out', async () => {
    actions().setChoices({
      comfort: 2,
      exclusions: ['strangers'],
      interests: [],
    });
    await openJourneys();

    expect(
      screen.getByText(/of the 30 days are changed to fit your choices/u),
    ).toBeTruthy();
  });

  it('says that days are new because of what was done lately', async () => {
    const [first, second] = journeys[0].days;
    const yesterday = addDays(getDay(now()), -1);

    useStretch.setState({
      entries: Object.fromEntries(
        [first, second].map((challengeId) => [
          challengeId,
          makeEntry(yesterday, { challengeId, id: challengeId }),
        ]),
      ),
    });
    await openJourneys();

    expect(
      screen.getByText(
        '2 days are new, because you did their challenges lately.',
      ),
    ).toBeTruthy();
  });

  it('says when a journey has started', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');

    await openJourneys();
    await press('Start the free three days');

    expect(announce).toHaveBeenCalledWith(
      'Journey started. Day 1 is today’s challenge.',
    );
  });

  it('starts tomorrow when today is already done', async () => {
    actions().finish(actions().openToday(false).id, {});
    await openJourneys();
    await press('Start the free three days');

    expect(screen.getByText('Day 1 comes tomorrow.')).toBeTruthy();
    expect(selectToday(useStretch.getState(), getDay(now()))?.source).toBe(
      'daily',
    );
  });
});
