import { Gradient, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Fragment } from 'react';
import { getChallenge } from '@/challenges/library';
import { getPoints } from '@/rules/points';
import { useStretch } from '@/store/store';
import { gradients } from '@/theme';
import { type Entry } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { OpeningRings } from '@/ui/OpeningRings';
import { Page } from '@/ui/Page';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';
import { CountQuestion } from './CountQuestion';
import { describeChoices } from './firsts';
import { FocusedTitle } from './FocusedTitle';
import { useStep } from './useStep';

const LONGER = 4;

type Properties = { readonly entry: Entry };

/** What the first challenge gave: a memory, points, and what comes next. */
export const FirstMemory = ({ entry }: Properties) => {
  const choices = useStretch((state) => state.choices);
  const { isLarge } = useTextSize();
  const moveOn = useStep('challenge');
  const challenge = getChallenge(entry.challengeId);
  const points = `+${getPoints(entry)} points`;

  return (
    <Page
      footer={
        <Fragment>
          {isLarge ? null : (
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
    >
      <FocusedTitle
        title={
          (entry.longer ?? 0) >= LONGER
            ? 'There was room in that minute'
            : 'Quick, and yours to keep'
        }
      />
      <Gradient
        accessibilityLabel={`Your first memory, ${points}. ${challenge?.text} ${challenge?.why}`}
        accessible
        borderCurve="continuous"
        borderRadius={28}
        flexGrow={1}
        gap={spacing.$24}
        justifyContent="space-between"
        overflow="hidden"
        padding={spacing.$24}
        stops={gradients.dusk}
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
        <OpeningRings />
      </Gradient>
      <Words title={describeChoices(choices)} />
      {isLarge ? <CountQuestion /> : null}
    </Page>
  );
};
