import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { setClockOffset } from '@shared/time';
import { act, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { useStretch } from '@/store/store';
import { useQuestions } from '@/ui/confirm';
import { pressAndGo } from '@/ui/testing';
import { getStopQuestion } from '../journeyCopy';
import { openScreens, press, startOver } from '../testing';

const STOP = 'Stop this journey';
const DAY = 24 * 60 * 60 * 1000;

const actions = () => useStretch.getState().actions;

const openJourneys = () =>
  openScreens([{ name: 'Tabs' }, { name: 'Journeys' }]);

const reply = (isYes: boolean) =>
  act(() => {
    useQuestions.getState()[0].answer(isYes);
  });

describe('starting and stopping a journey', () => {
  beforeEach(startOver);

  afterEach(() => {
    setClockOffset(0);
    jest.useRealTimers();
  });

  it('says before starting that it takes the place of today’s', async () => {
    const line = 'Day 1 takes the place of today’s challenge.';

    actions().openToday(false);

    await openJourneys();

    expect(screen.getByText(line)).toBeTruthy();

    await screen.unmount();
    actions().finish(actions().openToday(false).id, {});
    await openJourneys();

    expect(screen.queryByText(line)).toBeNull();
  });

  it('asks before it stops, and says what is kept', async () => {
    actions().startJourney('courage', false);
    actions().finish(actions().openToday(false).id, {});
    setClockOffset(DAY);
    await openJourneys();
    await pressAndGo(screen.getByRole('button', { name: STOP }));

    expect(useQuestions.getState()[0]).toMatchObject({
      detail:
        'What you’ve done stays in your memories. Today’s challenge stays too, and tomorrow is an ordinary day again. You can start again any time, and it goes on where you left off.',
      title: 'Stop 30 Days of Courage?',
    });

    await reply(false);

    expect(useStretch.getState().journey?.id).toBe('courage');
  });

  it('keeps today’s challenge and its place after that', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');

    actions().startJourney('courage', false);
    actions().finish(actions().openToday(false).id, {});
    setClockOffset(DAY);

    const { id } = actions().openToday(false);

    await openJourneys();
    await pressAndGo(screen.getByRole('button', { name: STOP }));
    await reply(true);

    expect(useStretch.getState().journey).toBeUndefined();
    expect(actions().openToday(false)).toMatchObject({ id, source: 'journey' });
    expect(announce).toHaveBeenCalledWith(
      'Journey stopped. Today’s challenge stays.',
    );
    expect(screen.queryByRole('button', { name: STOP })).toBeNull();

    await press('Go on with day 2');

    expect(screen.getByText('Day 2 is today’s challenge.')).toBeTruthy();
  });
});

describe('getStopQuestion', () => {
  const title = '30 Days of Play';

  it('says when going on later takes Oddquest+', () => {
    expect(
      getStopQuestion({ canReturn: false, done: 2, title }).detail,
    ).toMatch(/Going on with it later is part of Oddquest\+\.$/u);
  });

  it('speaks of no days done before there are any', () => {
    expect(getStopQuestion({ canReturn: true, done: 0, title }).detail).toBe(
      'Today’s challenge stays, and tomorrow is an ordinary day again. You can start it again any time.',
    );
  });
});
