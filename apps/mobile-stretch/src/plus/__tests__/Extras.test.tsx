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
import { challenges, getChallenge } from '@/challenges/library';
import * as offers from '@/challenges/pickExtras';
import { isLight } from '@/challenges/pickPool';
import { type Ability, type Challenge } from '@/challenges/types';
import { getLocal, now } from '@/clock';
import { addDays, getDay } from '@/rules/days';
import { makeEntry } from '@/rules/testing';
import { selectExtras, selectToday } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { type Rating } from '@/types';
import { useQuestions } from '@/ui/confirm';
import { pressAndGo } from '@/ui/testing';
import { describeExtra, getExtraText } from '../describeExtra';
import {
  openScreens,
  press,
  pressRadio,
  setStore,
  startOver,
} from '../testing';

const START = 'Take this one';
const EVERYTHING: Ability[] = ['hearing', 'moving', 'seeing', 'standing'];
const withEasier = challenges.filter(({ easier }) => easier !== undefined);
const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');

const needsTrip = ({ asks, trip }: Challenge): boolean =>
  Boolean(trip) && asks !== undefined;

const openExtras = () => openScreens([{ name: 'Tabs' }, { name: 'Extras' }]);

const getStarted = () => selectExtras(useStretch.getState(), getDay(now()));

const getChosen = () =>
  getStarted().map(({ challengeId }) => getChallenge(challengeId));

const getPutBack = () => `Put it back, ${getChosen()[0]?.text}`;

const getOffered = () => {
  const { choices, entries } = useStretch.getState();

  return offers.offerExtras({
    choices,
    entries: Object.values(entries),
    isLight: isLight(getLocal(now()).hour),
    today: getDay(now()),
  }).fresh;
};

describe('extra challenges', () => {
  beforeEach(startOver);

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows a free person what they are, and opens the offer', async () => {
    const { getRoute } = await openExtras();

    expect(screen.queryByRole('radio')).toBeNull();

    await press('See Oddquest+');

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
    await pressRadio('Up to 5 min');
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

    expect(screen.getByText(/^You can take 2 more today\./u)).toBeTruthy();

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

  it('gives each choice a name of its own', async () => {
    await setStore('plus');
    await openExtras();

    const names = screen
      .getAllByRole('radio')
      .map(({ props }) => String(props.accessibilityLabel));

    expect(new Set(names).size).toBe(names.length);
  });

  it('puts one back, which frees its place', async () => {
    await setStore('plus');

    const { goBack } = await openExtras();

    await press(START);
    await goBack();

    await press(getPutBack());

    expect(getStarted()).toHaveLength(0);
    expect(screen.queryByText('Your extras today')).toBeNull();
    expect(announce).toHaveBeenCalledWith(
      'Put back. You can take 3 more today.',
    );
  });

  it('asks before it drops what was written about one', async () => {
    await setStore('plus');

    const { goBack } = await openExtras();

    await press(START);
    await goBack();
    useStretch
      .getState()
      .actions.saveDraft(getStarted()[0].id, { note: 'Half a' });

    const name = getPutBack();

    await pressAndGo(screen.getByRole('button', { name }));
    await act(() => {
      useQuestions.getState()[0].answer(false);
    });

    expect(getStarted()).toHaveLength(1);

    await pressAndGo(screen.getByRole('button', { name }));
    await act(() => {
      useQuestions.getState()[0].answer(true);
    });

    expect(getStarted()).toHaveLength(0);
  });

  it('says when a challenge needs a trip, which its easier version never does', () => {
    const trips = withEasier.filter((challenge) => needsTrip(challenge));
    const list = (hard?: Ability[]) =>
      trips.map((trip) => describeExtra(trip, hard)).join('\n');

    expect(list()).toMatch(/, plus the trip$/u);
    expect(list(EVERYTHING)).not.toContain('trip');
  });

  it('shows versions that ask for nothing someone finds hard', async () => {
    const { actions, choices } = useStretch.getState();

    actions.setChoices({ ...choices, hard: EVERYTHING });
    await setStore('plus');
    await openExtras();

    const words = getOffered().map((challenge) =>
      getExtraText(challenge, EVERYTHING),
    );

    expect(
      words.filter((text) => screen.queryByText(text) === null),
    ).toStrictEqual([]);
  });
});

/** Everything a gentle person can do was done, each on a day of its own. */
const finishAll = (longer: Rating) => {
  const today = getDay(now());

  useStretch.setState({
    choices: { comfort: 1, exclusions: [], interests: [] },
    entries: Object.fromEntries(
      challenges
        .filter(({ comfort }) => comfort === 1)
        .map(({ id }, index) => [
          id,
          makeEntry(addDays(today, -31 - (index % 50)), {
            challengeId: id,
            id,
            longer,
            source: 'extra',
          }),
        ]),
    ),
  });
};

describe('extra challenges when little is left', () => {
  beforeEach(startOver);

  afterEach(() => {
    jest.useRealTimers();
  });

  it('offers a step bolder, and what felt long before', async () => {
    finishAll(5);
    await setStore('plus');
    await openExtras();

    expect(screen.queryByText(/try another kind/iu)).toBeNull();
    expect(screen.getByText('A step bolder')).toBeTruthy();
    expect(screen.getByText('These felt long before')).toBeTruthy();

    await press(START);

    expect(getChosen()[0]?.comfort).toBe(2);
  });

  it('calls nothing a favorite that did not feel long', async () => {
    finishAll(3);
    await setStore('plus');
    await openExtras();

    expect(screen.queryByText('These felt long before')).toBeNull();
    expect(screen.getByText('Worth doing again')).toBeTruthy();
  });

  it('takes the filters off when nothing fits them', async () => {
    jest.spyOn(offers, 'offerExtras').mockReturnValue({ fresh: [] });
    await setStore('plus');
    await openExtras();
    await pressRadio('Social');

    expect(screen.getByText('Nothing fits that right now')).toBeTruthy();

    await press('Show every kind and length');

    expect(screen.getByRole('radio', { name: 'Any kind' })).toBeChecked();
    expect(screen.queryByText('Nothing fits that right now')).toBeNull();
    expect(screen.getByText('That’s all for now')).toBeTruthy();
  });
});
