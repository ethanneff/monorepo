import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Fragment } from 'react';
import { getChallenge } from '@/challenges/library';
import { getPoints } from '@/rules/points';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { GradientCard } from '@/ui/GradientCard';
import { Page } from '@/ui/Page';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';
import { CountQuestion } from './CountQuestion';
import { describeChoices } from './firsts';
import { useStep } from './useStep';

const LONGER = 4;

type Properties = { readonly entry: Entry };

/** What the first challenge gave: a memory, points, and what comes next. */
export const FirstMemory = ({ entry }: Properties) => {
  const choices = useStretch((state) => state.choices);
  const { isLarge, isShort } = useTextSize();
  // In the footer it would hide the memory on a small phone.
  const isAskedInside = isLarge || isShort;
  const moveOn = useStep('challenge');
  const challenge = getChallenge(entry.challengeId);
  const points = `+${getPoints(entry)} points`;

  return (
    <Page
      footer={
        <Fragment>
          {isAskedInside ? null : (
            <View paddingBottom={spacing.$8}>
              <CountQuestion />
            </View>
          )}
          <ActionButton
            onPress={moveOn}
            title="Continue"
          />
        </Fragment>
      }
      isNew
      title={
        (entry.longer ?? 0) >= LONGER
          ? 'There was room in that minute'
          : 'Quick, and yours to keep'
      }
    >
      <GradientCard
        accessibilityLabel={`Your first memory, ${points}. ${challenge?.text} ${challenge?.why}`}
        fills
        hasRings
        justifyContent="space-between"
      >
        <View
          columnGap={spacing.$16}
          flexDirection="row"
          flexWrap="wrap"
          justifyContent="space-between"
        >
          <Words
            isOnGradient
            size="strong"
            title="Your first memory"
          />
          <Words
            isOnGradient
            size="strong"
            title={points}
          />
        </View>
        <Words
          isOnGradient
          size="section"
          title={challenge?.text ?? ''}
        />
        <Words
          isOnGradient
          title={challenge?.why ?? ''}
        />
      </GradientCard>
      <Words title={describeChoices(choices)} />
      {isAskedInside ? <CountQuestion /> : null}
    </Page>
  );
};
