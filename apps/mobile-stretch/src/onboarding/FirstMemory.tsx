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

const LONGER = 4;

type Properties = {
  readonly entry: Entry;
  readonly onContinue: () => void;
};

/** What the first challenge gave: a memory, points, and what comes next. */
export const FirstMemory = ({ entry, onContinue }: Properties) => {
  const { isShort } = useTextSize();
  const choices = useStretch((state) => state.choices);
  const challenge = getChallenge(entry.challengeId);
  const version = challenge && getVersion(challenge, entry.easier === true);
  // A short screen keeps the answers under the card in view, and shows less in it.
  const text = version?.text ?? '';
  const why = isShort ? '' : (version?.why ?? '');
  const points = `+${getPoints(entry)} points`;

  return (
    <Page
      footer={
        <ActionButton
          onPress={onContinue}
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
        accessibilityLabel={`Your first memory, ${points}. ${text} ${why}`.trim()}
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
          size={isShort ? 'strong' : 'section'}
          title={text}
        />
        {why === '' ? null : (
          <Words
            isOnGradient
            title={why}
          />
        )}
      </GradientCard>
      <Words
        color="foreground"
        size={isShort ? 'detail' : 'body'}
        title={describeChoices(choices)}
      />
      <CountQuestion />
    </Page>
  );
};
