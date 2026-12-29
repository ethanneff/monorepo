import { useMemo } from 'react';
import { useAccess } from '@/access';
import { useLapseQuestion } from '@/plus/useLapseQuestion';
import { getDay } from '@/rules/days';
import { selectDone } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { DoneDay } from './DoneDay';
import { getMoment } from './getMoment';
import { OpenDay } from './OpenDay';
import { useNow } from './useNow';
import { useOpenChallenge } from './useOpenChallenge';

export const TodayScreen = () => {
  useLapseQuestion();

  const time = useNow();
  const day = getDay(time);
  const { isPlus } = useAccess();
  const { entry, isOpen, open } = useOpenChallenge(day, isPlus);
  const entries = useStretch((state) => state.entries);
  const moment = useMemo(
    () => getMoment(Object.values(entries), day),
    [day, entries],
  );

  return entry?.status === 'done' ? (
    <DoneDay
      day={day}
      entry={entry}
      isPlus={isPlus}
      moment={moment}
      time={time}
    />
  ) : (
    <OpenDay
      day={day}
      entry={entry}
      isOpen={isOpen}
      isPlus={isPlus}
      // Someone who comes back from finishing another one starts at the top.
      key={`${day} ${selectDone({ entries }).length}`}
      moment={moment}
      onSwapped={open}
      time={time}
    />
  );
};
