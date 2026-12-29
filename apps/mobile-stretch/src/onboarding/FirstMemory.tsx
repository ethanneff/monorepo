import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { getChallenge } from '@/challenges/library';
import { getVersion } from '@/challenges/version';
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
  const { isShort } = useTextSize();
  const choices = useStretch((state) => state.choices);
  const moveOn = useStep('challenge');
  const challenge = getChallenge(entry.challengeId);
  const version = challenge && getVersion(challenge, entry.easier === true);
  const points = `+${getPoints(entry)} points`;

  return (
    <Page
      footer={
        <ActionButton
          onPress={moveOn}
          title="Continue"
        />
      }
      isNew
      title={
        (entry.longer ?? 0) >= LONGER
          ? 'There was room in that minute'
          : 'Quick, and yours to keep'
      }
    >
      <GradientCard
        accessibilityLabel={`Your first memory, ${points}. ${version?.text} ${version?.why}`}
        fills
        hasRings
        // What the answers changed comes after it, and has to show too.
        isCompact={isShort}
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
          title={version?.text ?? ''}
        />
        <Words
          isOnGradient
          title={version?.why ?? ''}
        />
      </GradientCard>
      <Words title={describeChoices(choices)} />
      <CountQuestion />
    </Page>
  );
};
