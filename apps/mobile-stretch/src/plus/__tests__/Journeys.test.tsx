import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { getAccess } from '@/access';
import { journeys } from '@/challenges/journeys';
import { now, setClockOffset } from '@/clock';
import { addDays, getDay } from '@/rules/days';
import { makeEntry } from '@/rules/testing';
import { selectToday } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { useQuestions } from '@/ui/confirm';
import { pressAndGo } from '@/ui/testing';
import {
  openScreens,
  press,
  pressRadio,
  setStore,
  startOver,
} from '../testing';

const SWITCH = 'Switch to this journey';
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

const getNames = () =>
  screen
    .getAllByRole('radio')
    .map(({ props }) => String(props.accessibilityLabel));

describe('journeys', () => {
  beforeEach(startOver);

  afterEach(() => {
    setClockOffset(0);
    jest.useRealTimers();
  });

  it('gives a free person the first three days, and says so before', async () => {
    const { getPath, getRoute } = await openJourneys();

    expect(
      screen.getByText(/you get the first three days of one journey/u),
    ).toBeTruthy();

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
    expect(
      screen.getByText(/^Day 4 waits here.* It’s something \w+, \d+ minutes?/u),
    ).toBeTruthy();

    await press('See Oddquest+');

    expect(getRoute()).toMatchObject({
      name: 'Offer',
      params: { feature: 'journeys', trigger: 'feature' },
    });
  });

  it('goes on where it stopped with Oddquest+', async () => {
    actions().startJourney('courage', false);
    doDays(3);
    await setStore('plus');
    await openJourneys();

    expect(screen.getByText('Day 4 is today’s challenge.')).toBeTruthy();
  });

  it('asks before switching, and says that the other keeps its place', async () => {
    await setStore('plus');
    actions().startJourney('courage', true);
    doDays(1);
    await openJourneys();
    await pressRadio('30 Days of Play');
    await pressAndGo(screen.getByRole('button', { name: SWITCH }));

    const [question] = useQuestions.getState();

    expect(question.detail).toBe(
      '30 Days of Courage keeps its place. Go back to it any time, and day 2 comes next.',
    );

    await act(() => {
      question.answer(false);
    });

    expect(useStretch.getState().journey?.id).toBe('courage');

    await pressAndGo(screen.getByRole('button', { name: SWITCH }));
    await act(() => {
      useQuestions.getState()[0].answer(true);
    });

    expect(useStretch.getState().journey?.id).toBe('play');
    expect(
      screen.getByRole('radio', {
        name: '30 Days of Courage, 1 of 30 days done',
      }),
    ).toBeTruthy();
  });

  it('goes back to one that was left where it stopped', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');

    await setStore('plus');
    actions().startJourney('courage', true);
    doDays(2);
    actions().startJourney('play', true);
    await openJourneys();
    await pressRadio('30 Days of Courage, 2 of 30 days done');

    expect(screen.getByText('It goes on with day 3.')).toBeTruthy();

    await pressAndGo(screen.getByRole('button', { name: SWITCH }));
    await act(() => {
      useQuestions.getState()[0].answer(true);
    });

    expect(announce).toHaveBeenCalledWith(
      'The journey goes on. Day 3 is today’s challenge.',
    );
  });

  it('marks what needs Oddquest+ before it is tapped', async () => {
    actions().startJourney('courage', false);
    doDays(1);
    await openJourneys();

    expect(getNames()).toStrictEqual([
      '30 Days of Courage, Under way',
      '30 Days of Noticing, part of Oddquest+',
      '30 Days of Play, part of Oddquest+',
    ]);
  });

  it('leads from buying straight to the day that waited', async () => {
    actions().startJourney('courage', false);
    doDays(3);

    // The day began with an ordinary challenge.
    expect(actions().openToday(false).source).toBe('daily');

    const { getPath, getRoute } = await openJourneys();

    await press('See Oddquest+');

    expect(screen.getByText('Day 4 is waiting for you')).toBeTruthy();

    await press('Try 14 days free');
    await press('Go on with day 4');

    expect(getPath()).toStrictEqual(['Tabs']);
    expect(getRoute()).toMatchObject({ name: 'Tabs' });
    expect(actions().openToday(true)).toMatchObject({
      journeyId: 'courage',
      source: 'journey',
    });
  });

  it('says after buying that the day comes tomorrow when today is in use', async () => {
    actions().startJourney('courage', false);
    doDays(3);
    actions().saveDraft(actions().openToday(false).id, { longer: 4 });

    const { getPath } = await openJourneys();

    await press('See Oddquest+');
    await press('Try 14 days free');

    expect(
      screen.getByText(/Day 4 of 30 Days of Courage comes tomorrow/u),
    ).toBeTruthy();

    await press('See your journey');

    expect(getPath()).toStrictEqual(['Tabs', 'Journeys']);
    expect(screen.getByText('Day 4 comes tomorrow.')).toBeTruthy();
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
        '2 days are changed, because you did their challenges lately.',
      ),
    ).toBeTruthy();
  });

  it('says what courage is for someone who leaves out needing others', async () => {
    const { choices } = useStretch.getState();

    actions().setChoices({ ...choices, exclusions: ['company'] });
    await openJourneys();

    expect(screen.getByText(/^Start with something made badly/u)).toBeTruthy();
    expect(screen.queryByText(/a kind word to a friend/u)).toBeNull();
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
