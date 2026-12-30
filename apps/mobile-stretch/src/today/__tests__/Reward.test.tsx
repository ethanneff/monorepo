import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Fragment } from 'react';
import { now } from '@/clock';
import { getDay } from '@/rules/days';
import { makeEntry } from '@/rules/testing';
import { selectExtras } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { fakeNavigation } from '@/testing/fakeNavigation';
import { runScenario } from '@/testing/scenarios';
import { type Rating } from '@/types';
import { ConfirmBox } from '@/ui/ConfirmBox';
import { answer, pressAndGo, setTextSize } from '@/ui/testing';
import { ChallengeScreen } from '../Challenge';
import { RewardScreen } from '../Reward';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const actions = () => useStretch.getState().actions;

const finish = async (longer?: Rating) => {
  const { id } = actions().openToday(false);

  actions().finish(id, { longer, note: 'Cardamom' });
  await render(<RewardScreen route={{ params: { entryId: id } }} />);

  return id;
};

describe('reward', () => {
  beforeEach(async () => {
    setTextSize(1);
    await runScenario('day2');
  });

  it('shows what changed', async () => {
    await finish(5);

    expect(
      screen.getByRole('header', { name: /^That day just got wider\./u }),
    ).toBeTruthy();
    expect(screen.getByLabelText('+20 points')).toBeTruthy();
    expect(screen.getByLabelText('2 days in a row')).toBeTruthy();
    expect(screen.getByLabelText(/rest days? left$/u)).toBeTruthy();
    expect(
      screen.getByLabelText(/level 1, \d+ points to level 2$/u),
    ).toBeTruthy();
  });

  it('shows the meter, and the new memory, which opens', async () => {
    const id = await finish(5);

    expect(
      screen.getByRole('progressbar', { name: /^Time Expansion Meter/u }),
    ).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: /Cardamom/u }));

    expect(fakeNavigation.navigate).toHaveBeenCalledWith('Memory', {
      entryId: id,
    });
  });

  it('has the level in view, above the memory', async () => {
    await finish(5);

    const page = JSON.stringify(screen.toJSON());

    expect(page.indexOf(' to level 2')).toBeLessThan(
      page.indexOf('Saved as a memory'),
    );
  });

  it('never says that an answer took something away', async () => {
    await finish(1);

    expect(
      screen.getByRole('progressbar', { name: /They felt/u }),
    ).toBeTruthy();
    expect(screen.queryByText(/Down|Up/u)).toBeNull();
  });

  it('says the points and a new level where a screen reader starts', async () => {
    const { entries } = useStretch.getState();
    const { id } = actions().openToday(false);

    // Enough of the same kind to reach a level with this one.
    useStretch.setState({
      entries: {
        ...entries,
        [id]: {
          ...useStretch.getState().entries[id],
          challengeId: 'social-001',
        },
        old: makeEntry('2026-12-01', {
          challengeId: 'social-003',
          id: 'old',
          longer: 4,
          note: 'Mei',
        }),
        older: makeEntry('2026-12-02', {
          challengeId: 'social-004',
          id: 'older',
          longer: 4,
          note: 'Mei',
        }),
      },
    });
    await finish(5);

    expect(
      screen.getByRole('header', {
        name: 'That day just got wider. 20 points. You reached Social level 2.',
      }),
    ).toBeTruthy();
  });

  it('stays honest about a day that flew by', async () => {
    await finish(1);

    expect(screen.queryByText('That day just got wider')).toBeNull();
    expect(
      screen.getByRole('header', { name: /^You kept a piece of today\./u }),
    ).toBeTruthy();
  });

  it('leads to today’s challenge when another day was finished', async () => {
    const [last] = Object.values(useStretch.getState().entries);

    actions().openToday(false);
    await render(<RewardScreen route={{ params: { entryId: last.id } }} />);

    expect(last.day).not.toBe(getDay(now()));
    expect(
      screen.getByRole('button', { name: 'Show me today’s' }),
    ).toBeTruthy();
  });

  it('survives an entry that is gone', async () => {
    await render(<RewardScreen route={{ params: { entryId: 'gone' } }} />);

    expect(screen.getByRole('button', { name: 'Back to today' })).toBeTruthy();
  });
});

describe('challenge', () => {
  beforeEach(async () => {
    setTextSize(1);
    await runScenario('day2', { store: 'plus' });
  });

  it('opens an extra and leads to its reflection', async () => {
    actions().startExtra('social-001', true);

    const [{ id: entryId }] = selectExtras(
      useStretch.getState(),
      getDay(now()),
    );

    await render(<ChallengeScreen route={{ params: { entryId } }} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Done it' }));

    expect(fakeNavigation.navigate).toHaveBeenCalledWith('Reflect', {
      entryId,
    });
  });

  it('puts an extra back, after a question when something was added', async () => {
    actions().startExtra('social-001', true);

    const [{ id: entryId }] = selectExtras(
      useStretch.getState(),
      getDay(now()),
    );

    actions().saveDraft(entryId, { note: 'Half a thought' });
    await render(
      <Fragment>
        <ChallengeScreen route={{ params: { entryId } }} />
        <ConfirmBox />
      </Fragment>,
    );
    await pressAndGo(screen.getByRole('button', { name: 'Put it back' }));

    expect(fakeNavigation.goBack).not.toHaveBeenCalled();

    await answer('Put it back and delete it');

    expect(fakeNavigation.goBack).toHaveBeenCalledTimes(1);
    expect(
      selectExtras(useStretch.getState(), getDay(now())).filter(
        ({ status }) => status === 'active',
      ),
    ).toStrictEqual([]);
  });

  it('shows the memory of one that is finished', async () => {
    const { id } = actions().openToday(true);

    actions().finish(id, {});
    await render(<ChallengeScreen route={{ params: { entryId: id } }} />);

    expect(screen.queryByRole('button', { name: 'Done it' })).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'See this day' }));

    expect(fakeNavigation.navigate).toHaveBeenCalledWith('Memory', {
      entryId: id,
    });
  });
});
