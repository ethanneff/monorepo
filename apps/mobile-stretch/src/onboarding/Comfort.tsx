import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { type Ability } from '@/challenges/types';
import { getVersion, needsEasier } from '@/challenges/version';
import { useStretch } from '@/store/store';
import { type Comfort, type Exclusion } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { ChangeAnnouncement } from '@/ui/ChangeAnnouncement';
import { OptionTile } from '@/ui/OptionTile';
import { Page } from '@/ui/Page';
import { SectionTitle } from '@/ui/SectionTitle';
import { Words } from '@/ui/Words';
import {
  abilities,
  exclusions,
  followExclusions,
  getExample,
  levels,
} from './firsts';
import { toggle } from './toggle';
import { useStep } from './useStep';

const TITLE = 'How far should we stretch?';

const handleLevel = (comfort: Comfort) => () => {
  const { actions, choices } = useStretch.getState();

  actions.setChoices({ ...choices, comfort });
};

const handleExclusion = (id: Exclusion) => () => {
  const { actions, choices } = useStretch.getState();

  actions.setChoices({
    ...choices,
    exclusions: toggle(choices.exclusions, id),
  });
};

const handleAbility = (ability: Ability) => () => {
  const { actions, choices } = useStretch.getState();

  actions.setChoices({ ...choices, hard: toggle(choices.hard ?? [], ability) });
};

export const ComfortScreen = () => {
  const choices = useStretch((state) => state.choices);
  const moveOn = useStep('comfort');
  const challenge = getExample(choices);
  const example =
    challenge && getVersion(challenge, needsEasier(challenge, choices.hard));
  const spoken = example && `One you could get: ${example.text}`;

  const handleContinue = useCallback(() => {
    followExclusions();
    moveOn();
  }, [moveOn]);

  return (
    <Page
      footer={
        <ActionButton
          onPress={handleContinue}
          title="Continue"
        />
      }
      title={TITLE}
    >
      <View gap={spacing.$16}>
        <View
          accessibilityLabel={TITLE}
          accessibilityRole="radiogroup"
          gap={spacing.$12}
        >
          {levels.map(({ detail, level, title }) => (
            <OptionTile
              checked={level === choices.comfort}
              detail={detail}
              key={level}
              onPress={handleLevel(level)}
              role="radio"
              title={title}
            />
          ))}
        </View>
        <ChangeAnnouncement text={spoken} />
        {example ? (
          <View
            accessibilityLabel={spoken}
            accessible
            gap={spacing.$4}
          >
            <Words
              size="detail"
              title="One you could get"
            />
            <Words title={example.text} />
          </View>
        ) : null}
      </View>
      <View gap={spacing.$12}>
        <View gap={spacing.$4}>
          <SectionTitle title="Anything to leave out?" />
          <Words
            color="mutedForeground"
            title="Optional. You can change it later."
          />
        </View>
        {exclusions.map(({ id, title }) => (
          <OptionTile
            checked={choices.exclusions.includes(id)}
            key={id}
            onPress={handleExclusion(id)}
            role="checkbox"
            title={title}
          />
        ))}
      </View>
      <View gap={spacing.$12}>
        <View gap={spacing.$4}>
          <SectionTitle title="Is any of this hard for you?" />
          <Words
            color="mutedForeground"
            title="Optional. We’ll leave out challenges that need it, or change them so they don’t."
          />
        </View>
        {abilities.map(({ ability, detail, title }) => (
          <OptionTile
            checked={choices.hard?.includes(ability) === true}
            detail={detail}
            key={ability}
            onPress={handleAbility(ability)}
            role="checkbox"
            title={title}
          />
        ))}
      </View>
    </Page>
  );
};
