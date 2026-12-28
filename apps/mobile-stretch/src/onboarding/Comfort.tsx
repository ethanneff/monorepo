import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useStretch } from '@/store/store';
import { type Comfort, type Exclusion } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { ChangeAnnouncement } from '@/ui/ChangeAnnouncement';
import { OptionTile } from '@/ui/OptionTile';
import { Page } from '@/ui/Page';
import { SectionTitle } from '@/ui/SectionTitle';
import { Words } from '@/ui/Words';
import { exclusions, getExample, levels } from './firsts';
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

export const ComfortScreen = () => {
  const choices = useStretch((state) => state.choices);
  const moveOn = useStep('comfort');
  const example = getExample(choices);
  const spoken = example && `One you could get: ${example.text}`;

  return (
    <Page
      footer={
        <ActionButton
          onPress={moveOn}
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
    </Page>
  );
};
