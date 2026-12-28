import { addDays } from '@/rules/days';
import { getJourneyPlan, getProgress } from '@/store/journey';
import { selectToday } from '@/store/selectors';
import { type StretchState } from '@/store/types';

export type JourneyView = {
  /** How many days were changed for what this person left out. */
  adapted: number;
  /** Days done in it earlier, when it isn't the one under way. */
  before: number;
  done: number;
  length: number;
  /** How many days ahead were changed because they were done lately. */
  renewed: number;
  /**
  `active` is under way, `paused` waits for Stretch+ after the free days,
  `locked` needs Stretch+ to start, and `open` can be started now.
  */
  status: 'active' | 'locked' | 'open' | 'paused';
  /** When the next day of the one under way comes. */
  when: 'today' | 'tomorrow';
};

type State = Pick<StretchState, 'choices' | 'entries' | 'journey' | 'seed'>;

/** How one journey stands for this person. */
export const getJourneyView = (
  state: State,
  { id, isPlus, today }: { id: string; isPlus: boolean; today: string },
): JourneyView => {
  const { entries, journey } = state;
  const { adapted, days, renewed } = getJourneyPlan(id, state);
  const finished = Object.values(entries).filter(
    ({ source, status }) => source === 'journey' && status === 'done',
  );
  const shared = { adapted, length: days.length, renewed };

  if (journey?.id !== id) {
    return {
      ...shared,
      before: finished.filter(({ journeyId }) => journeyId === id).length,
      done: 0,
      status: isPlus || finished.length === 0 ? 'open' : 'locked',
      when: 'today',
    };
  }

  const { done } = getProgress(state, true);
  const entry = selectToday(state, today);
  const isLater =
    journey.startedOn >= addDays(today, 1) || entry?.status === 'done';

  return {
    ...shared,
    before: 0,
    done,
    status:
      getProgress(state, isPlus).challengeId === undefined
        ? 'paused'
        : 'active',
    when: isLater ? 'tomorrow' : 'today',
  };
};
