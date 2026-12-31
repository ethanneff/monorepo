import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import {
  cleanup,
  render,
  screen,
  userEvent,
} from '@testing-library/react-native';
import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import { AccessibilityInfo } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { services } from '@/services';
import { selectRecapDue } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { at } from '@/store/testing';
import { fakeNavigation } from '@/testing/fakeNavigation';
import { standIn } from '@/testing/purchases';
import { runScenario } from '@/testing/scenarios';
import { setTextSize } from '@/ui/testing';
import { RecapScreen } from '../Recap';

/** The day is a Monday, and every memory of day 7 is in the week before. */
const today = '2026-12-28';
const week = '2026-12-21';

const track = jest.spyOn(services.analytics, 'track');
const user = userEvent.setup({
  advanceTimers: (delay) => {
    jest.advanceTimersByTime(delay);
  },
});

const press = async (name: RegExp | string, role = 'button') => {
  await user.press(screen.getByRole(role, { name }));
};

const open = async (step?: 'share', opened = week) =>
  render(<RecapScreen route={{ params: { step, week: opened } }} />);

const answer = async (pace: number) => {
  await open();
  await press(new RegExp(`^${pace} of 5`, 'u'), 'radio');
  await press('Show my week');
};

/** Gives the week's best day a note, a photo, or both. */
const setBest = (changes: { note?: string; photo?: string }) => {
  useStretch.setState((state) => {
    for (const entry of Object.values(state.entries)) {
      Object.assign(entry, { note: undefined, photo: undefined }, changes);
    }
  });
};

describe('recap', () => {
  beforeEach(async () => {
    jest.useFakeTimers({ now: at(today, 12) });
    jest.clearAllMocks();
    setTextSize(1);
    await runScenario('day7');
    useStretch.getState().actions.setStatistics(true);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('asks how fast the week went before it shows it', async () => {
    await open();

    expect(
      screen.getByRole('header', { name: 'How fast did last week go by?' }),
    ).toBeTruthy();
    expect(screen.queryByText('Share my week')).toBeNull();
    expect(screen.getByRole('button', { name: 'Show my week' })).toBeDisabled();
  });

  it.each([
    [5, 'Last week felt a little longer than when you started'],
    [4, 'Last week felt about the same as when you started'],
    [2, 'Last week went by faster than when you started'],
  ])(
    'compares an answer of %i with the starting point',
    async (pace, title) => {
      await answer(pace);

      expect(screen.getByRole('header', { name: title })).toBeTruthy();
      expect(useStretch.getState().paces.at(-1)).toStrictEqual({
        day: '2026-12-27',
        pace,
      });
    },
  );

  it('reads out the words of an answer once it is picked', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');

    await open();

    expect(announce).not.toHaveBeenCalled();

    await press(/^2 of 5/u, 'radio');

    expect(announce).toHaveBeenCalledWith('Quite fast');
  });

  it('shows the week without an answer when someone skips it', async () => {
    await open();
    await press('Skip this');

    expect(
      screen.getByRole('header', {
        name: 'Last week had 6 days with something new',
      }),
    ).toBeTruthy();
    expect(useStretch.getState().paces).toHaveLength(1);
  });

  it('calls the week that ends today this week', async () => {
    jest.setSystemTime(at('2026-12-27', 18));
    await open();

    expect(
      screen.getByRole('header', { name: 'How fast did this week go by?' }),
    ).toBeTruthy();
  });

  it('keeps an answer at the tap, and stays due until the week was shown', async () => {
    const isDue = () => selectRecapDue(useStretch.getState(), at(today, 12));

    await open();
    await press(/^4 of 5/u, 'radio');

    expect(useStretch.getState().paces.at(-1)?.pace).toBe(4);
    expect(isDue()).toBe(week);

    // The phone closed the app before "Show my week".
    await cleanup();
    await open();

    expect(screen.getByText('Share my week')).toBeTruthy();
    expect(isDue()).toBeUndefined();
  });

  it('is not due again once it was skipped', async () => {
    expect(selectRecapDue(useStretch.getState(), at(today, 12))).toBe(week);

    await open();
    await press('Skip this');

    expect(
      selectRecapDue(useStretch.getState(), at(today, 12)),
    ).toBeUndefined();
  });

  it('counts a look at the week once, with the number of days', async () => {
    await answer(4);
    await press('Change my answer');
    await press('Show my week');

    expect(track.mock.calls).toStrictEqual([
      ['recap_viewed', expect.objectContaining({ active_days: 6 })],
    ]);
  });

  it('has nothing to show for a week without challenges', async () => {
    await open(undefined, '2026-12-07');

    expect(screen.getByText('Nothing from that week')).toBeTruthy();
    expect(screen.queryByText(/How fast/u)).toBeNull();
    expect(track).not.toHaveBeenCalled();
  });

  it('does not ask about a week from long ago', async () => {
    jest.setSystemTime(at('2027-01-20', 12));
    await open();

    expect(screen.queryByText(/How fast/u)).toBeNull();
    expect(screen.getByText('Share my week')).toBeTruthy();
  });

  describe('moving on', () => {
    it('goes to the offer after the first recap', async () => {
      await answer(4);
      await press('Done');

      expect(fakeNavigation.replace).toHaveBeenCalledWith('Offer', {
        trigger: 'recap',
      });
    });

    it.each([
      [
        'the offer was already shown today',
        () => {
          useStretch.getState().actions.showOffer('feature');
        },
      ],
      [
        'it is not the first recap',
        () => {
          useStretch.setState((state) => {
            state.offers.recapShown = true;
          });
        },
      ],
    ])('goes back when %s', async (_, prepare) => {
      prepare();
      await answer(4);
      await press('Done');

      expect(fakeNavigation.replace).not.toHaveBeenCalled();
      expect(fakeNavigation.goBack).toHaveBeenCalledTimes(1);
    });

    it('never offers Oddquest+ to someone who has it', async () => {
      standIn.set('plus');
      await runScenario('plus');
      await answer(4);
      await press('Done');

      expect(fakeNavigation.replace).not.toHaveBeenCalled();
      expect(fakeNavigation.goBack).toHaveBeenCalledTimes(1);
    });
  });

  describe('the shared picture', () => {
    const secret = 'marker-word on a note';

    it('holds no note or photo unless each is switched on', async () => {
      setBest({ note: secret, photo: 'a.jpg' });
      await open('share');

      expect(screen.queryByText(new RegExp(secret, 'u'))).toBeNull();
      expect(screen.queryByTestId('picture-photo')).toBeNull();

      await press(/^Add my note/u, 'switch');

      expect(screen.getAllByText(new RegExp(secret, 'u'))).not.toHaveLength(0);
      expect(screen.queryByTestId('picture-photo')).toBeNull();

      await press(/^Add my photo/u, 'switch');

      expect(screen.getAllByTestId('picture-photo')).not.toHaveLength(0);
    });

    it('offers nothing to add when there is nothing', async () => {
      setBest({});
      await open('share');

      expect(screen.queryAllByRole('switch')).toHaveLength(0);
    });

    it('is shared once, and only its number of days is counted', async () => {
      new File('file:///phone/capture.png').writeSync('picture');
      setBest({ note: secret });
      await open('share');
      await press(/^Add my note/u, 'switch');
      await press('Share this picture');

      expect(captureRef).toHaveBeenCalledTimes(1);
      expect(shareAsync).toHaveBeenCalledWith(
        'file:///phone/cache/shared/my-week-with-oddquest.jpg',
        expect.objectContaining({ mimeType: 'image/jpeg' }),
      );
      expect(track.mock.calls).toStrictEqual([
        ['recap_shared', expect.objectContaining({ active_days: 6 })],
      ]);
      expect(JSON.stringify(track.mock.calls)).not.toContain(secret);
    });

    it('leaves no copy, which can hold a note', async () => {
      new File('file:///phone/capture.png').writeSync('picture');
      await open('share');
      await press('Share this picture');

      expect(shareAsync).toHaveBeenCalledTimes(1);
      expect(new File('file:///phone/capture.png').exists).toBe(false);
      expect(new Directory(Paths.cache, 'shared').exists).toBe(false);
    });

    it('says so when it could not be made', async () => {
      jest.mocked(captureRef).mockRejectedValueOnce(new Error('no'));
      await open('share');
      await press('Share this picture');

      expect(
        screen.getByText('The picture could not be made. Try again.'),
      ).toBeTruthy();
      expect(track).not.toHaveBeenCalled();
    });
  });
});
