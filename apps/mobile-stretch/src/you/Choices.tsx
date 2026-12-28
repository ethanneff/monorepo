import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { type Choices } from '@/challenges/types';
import { exclusions, levels } from '@/onboarding/firsts';
import { toggle } from '@/onboarding/toggle';
import { useStretch } from '@/store/store';
import { type Category } from '@/types';
import { categories } from '@/ui/categories';
import { OptionTile } from '@/ui/OptionTile';
import { Page } from '@/ui/Page';
import { SectionTitle } from '@/ui/SectionTitle';

const COMFORT = 'How far to stretch';

const change = (make: (choices: Choices) => Partial<Choices>) => () => {
  const { actions, choices } = useStretch.getState();

  actions.setChoices({ ...choices, ...make(choices) });
};

const handleEasier = () => {
  const { actions, prefersEasier } = useStretch.getState();

  actions.setPrefersEasier(!prefersEasier);
};

export const ChoicesScreen = () => {
  const choices = useStretch((state) => state.choices);
  const prefersEasier = useStretch((state) => state.prefersEasier);

  return (
    <Page
      lead="Changes start with your next challenge. Swap today’s if it doesn’t fit."
      title="Choices"
    >
      <View gap={spacing.$12}>
        <SectionTitle title="More of these" />
        {(Object.keys(categories) as Category[]).map((category) => (
          <OptionTile
            checked={choices.interests.includes(category)}
            icon={categories[category].icon}
            iconColor={categories[category].color}
            key={category}
            onPress={change(({ interests }) => ({
              interests: toggle(interests, category),
            }))}
            role="checkbox"
            title={categories[category].title}
          />
        ))}
      </View>
      <View gap={spacing.$12}>
        <SectionTitle title={COMFORT} />
        <View
          accessibilityLabel={COMFORT}
          accessibilityRole="radiogroup"
          gap={spacing.$12}
        >
          {levels.map(({ detail, level, title }) => (
            <OptionTile
              checked={level === choices.comfort}
              detail={detail}
              key={level}
              onPress={change(() => ({ comfort: level }))}
              role="radio"
              title={title}
            />
          ))}
        </View>
      </View>
      <View gap={spacing.$12}>
        <SectionTitle title="What fits you" />
        <OptionTile
          checked={prefersEasier}
          detail="With less walking, standing, sight, or hearing. The original stays one tap away."
          onPress={handleEasier}
          role="checkbox"
          title="Show easier versions first"
        />
        <OptionTile
          checked={choices.hasJob === true}
          detail="Adds challenges for a workday, with coworkers"
          onPress={change(({ hasJob = false }) => ({ hasJob: !hasJob }))}
          role="checkbox"
          title="I work with others"
        />
        <OptionTile
          checked={choices.isEarly === true}
          detail="Adds challenges around sunrise"
          onPress={change(({ isEarly = false }) => ({ isEarly: !isEarly }))}
          role="checkbox"
          title="I’m up early"
        />
      </View>
      <View gap={spacing.$12}>
        <SectionTitle title="Leave out" />
        {exclusions.map(({ id, title }) => (
          <OptionTile
            checked={choices.exclusions.includes(id)}
            key={id}
            onPress={change((old) => ({
              exclusions: toggle(old.exclusions, id),
            }))}
            role="checkbox"
            title={title}
          />
        ))}
      </View>
    </Page>
  );
};
