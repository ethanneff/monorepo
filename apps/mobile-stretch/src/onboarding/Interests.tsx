import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { useStretch } from '@/store/store';
import { type Category } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { categories } from '@/ui/categories';
import { OptionTile } from '@/ui/OptionTile';
import { Page } from '@/ui/Page';
import { followInterests } from './firsts';
import { toggle } from './toggle';
import { useStep } from './useStep';

const options: { category: Category; detail: string }[] = [
  { category: 'social', detail: 'Small moments with other people' },
  { category: 'creative', detail: 'Making and imagining things' },
  { category: 'mindful', detail: 'Noticing what’s already there' },
  { category: 'adventurous', detail: 'Places and things you haven’t tried' },
  { category: 'reflective', detail: 'Looking back, and looking closer' },
];

const handleToggle = (category: Category) => () => {
  const { actions, choices } = useStretch.getState();

  actions.setChoices({
    ...choices,
    interests: toggle(choices.interests, category),
  });
};

export const InterestsScreen = () => {
  const interests = useStretch(({ choices }) => choices.interests);
  const moveOn = useStep('interests');

  const handleContinue = useCallback(() => {
    followInterests();
    moveOn();
  }, [moveOn]);

  return (
    <Page
      footer={
        <ActionButton
          onPress={handleContinue}
          title={interests.length === 0 ? 'Surprise me' : 'Continue'}
        />
      }
      lead="Pick any you like. You’ll see more of them."
      title="What are you in the mood for?"
    >
      <View gap={spacing.$12}>
        {options.map(({ category, detail }) => (
          <OptionTile
            checked={interests.includes(category)}
            detail={detail}
            icon={categories[category].icon}
            iconColor={categories[category].color}
            key={category}
            onPress={handleToggle(category)}
            role="checkbox"
            title={categories[category].title}
          />
        ))}
      </View>
    </Page>
  );
};
