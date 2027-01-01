import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useState } from 'react';
import { getChallenge } from '@/challenges/library';
import { now } from '@/clock';
import { BarRow } from '@/insights/BarRow';
import { getShare, lengthWords } from '@/insights/words';
import { getDay } from '@/rules/days';
import { useStretch } from '@/store/store';
import { type Entry, type Rating } from '@/types';
import { categories } from '@/ui/categories';
import { Notice } from '@/ui/Notice';
import { RatingScale } from '@/ui/RatingScale';
import { SectionTitle } from '@/ui/SectionTitle';
import { TextAction } from '@/ui/TextAction';
import { useNewPart } from '@/ui/useNewPart';
import { usePageProblem } from '@/ui/usePageProblem';

type Properties = { readonly entry: Entry };

/** How long the day felt, to change, or to say when nobody did. */
export const MemoryRating = ({ entry }: Properties) => {
  const { challengeId, day, id, longer } = entry;
  const [isChanging, setIsChanging] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const savedRef = useNewPart(isSaved && !isChanging);
  const { clearProblem, problem, showProblem } = usePageProblem<'notSaved'>();
  const challenge = getChallenge(challengeId);
  const look = challenge ? categories[challenge.category] : undefined;
  const question =
    day === getDay(now())
      ? 'Did today feel longer?'
      : 'Did that day feel longer?';

  const handleChange = useCallback(() => {
    setIsChanging(true);
  }, []);

  const handleRate = useCallback(
    (value: Rating) => {
      const result = useStretch.getState().actions.setRating(id, value);

      if (result === 'notSaved') {
        showProblem('notSaved');
      } else {
        clearProblem();
      }

      if (result !== 'done') {
        return;
      }

      setIsChanging(false);
      setIsSaved(true);
    },
    [clearProblem, id, showProblem],
  );

  if (longer !== undefined && !isChanging) {
    return (
      <View gap={spacing.$4}>
        <BarRow
          color={look?.color}
          icon={look?.icon}
          label={look?.title ?? 'This day'}
          ref={savedRef}
          share={getShare(longer)}
          value={lengthWords[longer]}
        />
        <TextAction
          onPress={handleChange}
          title="Change how it felt"
        />
      </View>
    );
  }

  return (
    <View gap={spacing.$12}>
      <SectionTitle
        isNew={isChanging}
        title={question}
      />
      <RatingScale
        accessibilityLabel={question}
        high="Much longer"
        low="It flew by"
        onChange={handleRate}
        value={longer}
      />
      {problem ? (
        <Notice
          text="Your phone couldn’t save this. Try again in a moment."
          tone="error"
        />
      ) : null}
    </View>
  );
};
