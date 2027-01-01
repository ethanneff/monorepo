import { useMemo } from 'react';
import { getPickReason } from '@/challenges/pickReason';
import { type WaitingDay } from '@/plus/getWaitingDay';
import { selectUndone } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { useTextSize } from '@/ui/useTextSize';
import { describeReason } from './describeReason';
import { getJourneyLine } from './getJourneyLine';
import { getRunNews } from './getRunNews';

type Input = {
  day: string;
  entry?: Entry;
  /** A special day has words of its own. */
  hasMoment: boolean;
  /** Where Today says that yesterday's keeps a run, when it does. */
  runPlace?: 'above' | 'below';
  /** The day of a journey that began to wait for Oddquest+. */
  waiting?: WaitingDay;
};

/**
What to know before the challenge: which day of a journey it is or why it was
picked, what a miss would do or has done, and why a day is open again.
*/
export const useDayLines = ({
  day,
  entry,
  hasMoment,
  runPlace,
  waiting,
}: Input): (string | undefined)[] => {
  const { isLarge } = useTextSize();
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
    () => getRunNews(Object.values(entries), day, isLarge),
    [day, entries, isLarge],
  );

  const again =
    entry?.status === 'active' && selectUndone({ entries }, day)
      ? 'You deleted what you saved today, so today is open again.'
      : undefined;

  const journeyLine = entry && getJourneyLine({ entries, journey }, entry);

  // The challenge has to stay in view under them.
  if (runPlace === 'above') {
    return [journeyLine, again, news];
  }

  const wait = waiting
    ? `Your free days of ${waiting.title} are done. Day ${waiting.day} is waiting below.`
    : undefined;
  const change = again ?? (runPlace === 'below' ? undefined : news);

  return hasMoment && change
    ? [journeyLine, change]
    : [wait ?? journeyLine ?? reason, change];
};
