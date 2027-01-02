import { addDays } from '@shared/time';
import { findDraft, hasDraft } from '@/store/entries';
import {
  getDaysDone,
  getJourneyPlan,
  getProgress,
  hasFreeDay,
} from '@/store/journey';
import { selectToday } from '@/store/selectors';
import { type StretchState } from '@/store/types';

export type JourneyView = {
  /** How many days were changed for what this person left out. */
  adapted: number;
  /** Days done, also in one that was left for another. */
  done: number;
  isCurrent: boolean;
  length: number;
  /** How many days ahead were changed because they were done lately. */
  renewed: number;
  /**
  `active` is under way, `paused` waits for Oddquest+ after the free days,
  `locked` needs Oddquest+ to start, and `open` can be started now.
  */
  status: 'active' | 'locked' | 'open' | 'paused';
  /** Whether starting it takes the place of a challenge that is open today. */
  takesToday: boolean;
  /** Whether all of it was done before, so it starts from the first day again. */
  wasFinished: boolean;
  /** When the next day of the one under way comes. */
  when: 'today' | 'tomorrow';
};

type State = Pick<
  StretchState,
  'choices' | 'drafts' | 'entries' | 'journey' | 'seed'
>;

/** How one journey stands for this person. */
export const getJourneyView = (
  state: State,
  { id, isPlus, today }: { id: string; isPlus: boolean; today: string },
): JourneyView => {
  const { entries, journey } = state;
  const { adapted, days, renewed } = getJourneyPlan(id, state);
  const done = getDaysDone(id, state).length;
  const finished = Object.values(entries).filter(
    ({ source, status }) => source === 'journey' && status === 'done',
  );
  const shared = {
    adapted,
    done,
    length: days.length,
    renewed,
    wasFinished:
      done === 0 && finished.some(({ journeyId }) => journeyId === id),
  };

  const entry = selectToday(state, today);

  if (journey?.id !== id) {
    return {
      ...shared,
      isCurrent: false,
      status: isPlus || hasFreeDay(id, entries) ? 'open' : 'locked',
      takesToday:
        entry?.status === 'active' &&
        entry.journeyId !== id &&
        !hasDraft(state, entry.id),
      when: 'today',
    };
  }

  // One that someone began to save keeps its day, and the journey's comes after.
  const isBegun =
    entry?.source === 'daily' && findDraft(state, entry.id) !== undefined;
  const isLater =
    journey.startedOn >= addDays(today, 1) ||
    entry?.status === 'done' ||
    isBegun;

  return {
    ...shared,
    isCurrent: true,
    status:
      getProgress(state, isPlus).challengeId === undefined
        ? 'paused'
        : 'active',
    takesToday: false,
    when: isLater ? 'tomorrow' : 'today',
  };
};
