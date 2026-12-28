import { View } from '@shared/components';
import { Fragment, useCallback, useState } from 'react';
import { now } from '@/clock';
import { getDay } from '@/rules/days';
import { useStretch } from '@/store/store';
import { type Rating } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { Page } from '@/ui/Page';
import { RatingScale } from '@/ui/RatingScale';
import { Words } from '@/ui/Words';
import { paceWords } from './paceWords';
import { findAnswer, getQuestion } from './weeks';

type Properties = {
  readonly onAnswered: () => void;
  readonly week: string;
};

export const PaceQuestion = ({ onAnswered, week }: Properties) => {
  const [pace, setPace] = useState<Rating | undefined>(
    () => findAnswer(useStretch.getState().paces, week)?.pace,
  );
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
        <Fragment>
          <ActionButton
            disabled={pace === undefined}
            onPress={handleShow}
            title="Show my week"
          />
          <ActionButton
            kind="quiet"
            onPress={onAnswered}
            title="Skip this"
          />
        </Fragment>
      }
      lead="Go with your first thought. Then we’ll look back at it together."
      title={question}
    >
      <RatingScale
        accessibilityLabel={question}
        high="It felt long"
        low="It flew by"
        onChange={setPace}
        value={pace}
      />
      <View accessibilityLiveRegion="polite">
        {pace === undefined ? null : (
          <Words
            size="strong"
            textAlign="center"
            title={paceWords[pace]}
          />
        )}
      </View>
    </Page>
  );
};
