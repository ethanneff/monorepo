import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { App } from '../App';
import { services } from '../services';
import { useStretch } from '../store/store';

const MARKER = 'marker-word';

const track = jest.spyOn(services.analytics, 'track');
const capture = jest.spyOn(services.errors, 'capture');
const links = jest.spyOn(Linking, 'addEventListener');

// Lets promises finish, and the short animations of a press.
const settle = async () => {
  await jest.advanceTimersByTimeAsync(1000);
};

/** Writes the marker word into every note there is. */
const markNotes = () => {
  const { entries } = useStretch.getState();

  useStretch.setState({
    entries: Object.fromEntries(
      Object.entries(entries).map(([id, entry]) => [
        id,
        entry.status === 'done' ? { ...entry, note: MARKER } : entry,
      ]),
    ),
  });
};

/** Opens the app, then a screen with a scenario. */
const open = async (path: string) => {
  await render(<App />);
  await act(settle);

  const [, listener] = links.mock.calls.at(-1) ?? [];

  await act(async () => {
    listener?.({ url: `stretch://test/${path}` });
    await settle();
    markNotes();
  });
};

const press = async (name: string) => {
  await fireEvent.press(await screen.findByRole('button', { name }));
  await act(settle);
};

const getEvents = () => track.mock.calls.map(([name]) => name);

const getSent = () => JSON.stringify([track.mock.calls, capture.mock.calls]);

describe('paths through the app, with a marker word in every note', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
    useStretch.getState().actions.removeAll();
    useStretch.getState().actions.setStatistics(true);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('counts an ordinary day once', async () => {
    await open('day2?open=Reflect');
    await fireEvent.press(screen.getByRole('radio', { name: /^4 of 5/u }));
    await fireEvent.changeText(
      screen.getByLabelText('Add a note, if you like'),
      MARKER,
    );
    await press('Save this day');

    expect(getEvents()).toStrictEqual([
      'challenge_finished',
      'reflection_answered',
    ]);
    expect(
      Object.values(useStretch.getState().entries).map(({ note }) => note),
    ).toContain(MARKER);
    expect(getSent()).not.toContain(MARKER);
  });

  it('counts a week’s recap once', async () => {
    await open('day14?open=Recap');

    expect(getEvents()).toStrictEqual(['recap_viewed']);
    expect(getSent()).not.toContain(MARKER);
  });

  it('counts an offer that starts a trial', async () => {
    await open('day14?open=Offer&trigger=recap');
    await press('Try 14 days free');

    expect(getEvents()).toStrictEqual([
      'offer_viewed',
      'purchase_started',
      'trial_started',
    ]);
    expect(getSent()).not.toContain(MARKER);
  });

  it('counts why someone left once', async () => {
    await open('day30?store=expired&open=Lapse');
    await fireEvent.press(
      screen.getByRole('radio', { name: 'It costs too much' }),
    );
    await press('Carry on with the free plan');

    expect(track.mock.calls).toStrictEqual([
      ['lapse_answered', { day_number: 29, reason: 'price' }],
    ]);
    expect(getSent()).not.toContain(MARKER);
  });
});
