import { useCallback } from 'react';
import { now } from '@/clock';
import { getDay } from '@/rules/days';
import { useStretch } from '@/store/store';
import { type Rating } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { Page } from '@/ui/Page';
import { RatingScale } from '@/ui/RatingScale';
import { Reply } from '@/ui/Reply';
import { paceWords } from './paceWords';
import { findAnswer, getQuestion } from './weeks';

type Properties = {
  /** Whether it took the place of the look back. */
  readonly isNew: boolean;
  readonly onAnswered: () => void;
  readonly week: string;
};

export const PaceQuestion = ({ isNew, onAnswered, week }: Properties) => {
  const pace = useStretch(({ paces }) => findAnswer(paces, week)?.pace);
  const reply = pace === undefined ? undefined : paceWords[pace];
  const question = getQuestion(week, getDay(now()));

  const handleChange = useCallback(
    (rating: Rating) => {
      useStretch.getState().actions.answerRecap(week, rating);
    },
    [week],
  );

  return (
    <Page
      footer={
        <ActionButton
          disabled={pace === undefined}
          onPress={onAnswered}
          title="Show my week"
        />
      }
      isNew={isNew}
      isQuestion
      lead="Go with your first thought. Then we’ll look back at it together."
      second={
        <ActionButton
          disabled={pace !== undefined}
          kind="quiet"
          onPress={onAnswered}
          title="Skip this"
        />
      }
      title={question}
    >
      <RatingScale
        accessibilityLabel={question}
        high="It felt long"
        low="It flew by"
        onChange={handleChange}
        value={pace}
      />
      <Reply
        isStrong
        text={reply ?? ''}
      />
    </Page>
  );
};
