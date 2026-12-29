import { useCallback, useState } from 'react';
import { now } from '@/clock';
import { getDay } from '@/rules/days';
import { useStretch } from '@/store/store';
import { type Rating } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { ChangeAnnouncement } from '@/ui/ChangeAnnouncement';
import { Page } from '@/ui/Page';
import { RatingScale } from '@/ui/RatingScale';
import { Words } from '@/ui/Words';
import { paceWords } from './paceWords';
import { findAnswer, getQuestion } from './weeks';

type Properties = {
  /** Whether it took the place of the look back. */
  readonly isNew: boolean;
  readonly onAnswered: () => void;
  readonly week: string;
};

export const PaceQuestion = ({ isNew, onAnswered, week }: Properties) => {
  const [pace, setPace] = useState<Rating | undefined>(
    () => findAnswer(useStretch.getState().paces, week)?.pace,
  );
  const reply = pace === undefined ? undefined : paceWords[pace];
  const question = getQuestion(week, getDay(now()));

  const handleShow = useCallback(() => {
    if (pace !== undefined) {
      useStretch.getState().actions.answerRecap(week, pace);
    }

    onAnswered();
  }, [onAnswered, pace, week]);

  return (
    <Page
      footer={
        <ActionButton
          disabled={pace === undefined}
          onPress={handleShow}
          title="Show my week"
        />
      }
      isNew={isNew}
      isQuestion
      lead="Go with your first thought. Then we’ll look back at it together."
      second={
        <ActionButton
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
        onChange={setPace}
        value={pace}
      />
      <ChangeAnnouncement text={reply} />
      {reply === undefined ? null : (
        <Words
          size="strong"
          textAlign="center"
          title={reply}
        />
      )}
    </Page>
  );
};
