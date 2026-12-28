import { useMemo } from 'react';
import { getPickReason } from '@/challenges/pickReason';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { describeReason } from './describeReason';
import { getJourneyLine } from './getJourneyLine';
import { getRunNews } from './getRunNews';

type Input = {
  day: string;
  entry?: Entry;
  /** A special day has words of its own. */
  hasMoment: boolean;
};

/**
What to know before the challenge: which day of a journey it is or why it was
picked, and what a miss would do or has done.
*/
export const useDayLines = ({
  day,
  entry,
  hasMoment,
}: Input): (string | undefined)[] => {
  const choices = useStretch((state) => state.choices);
  const entries = useStretch((state) => state.entries);
  const journey = useStretch((state) => state.journey);
  const seed = useStretch((state) => state.seed);
  const dailyId = entry?.source === 'daily' ? entry.challengeId : undefined;

  const reason = useMemo(() => {
    if (hasMoment || dailyId === undefined) {
      return undefined;
    }

    const found = getPickReason({
      challengeId: dailyId,
      choices,
      entries: Object.values(entries),
      seed,
      today: day,
    });

    return found && describeReason(found);
  }, [choices, dailyId, day, entries, hasMoment, seed]);

  const news = useMemo(
    () => getRunNews(Object.values(entries), day),
    [day, entries],
  );
  const journeyLine =
    entry && !hasMoment
      ? getJourneyLine({ entries, journey }, entry)
      : undefined;

  return [journeyLine ?? reason, news];
};
