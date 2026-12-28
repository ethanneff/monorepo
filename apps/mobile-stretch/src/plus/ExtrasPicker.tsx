import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useState } from 'react';
import { type Challenge } from '@/challenges/types';
import { now } from '@/clock';
import { useAppNavigation } from '@/navigation/routes';
import { getDay } from '@/rules/days';
import { EXTRAS_A_DAY } from '@/rules/limits';
import { selectExtras } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { type Category } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { categories } from '@/ui/categories';
import { EmptyState } from '@/ui/EmptyState';
import { OptionTile } from '@/ui/OptionTile';
import { Page } from '@/ui/Page';
import { SectionTitle } from '@/ui/SectionTitle';
import { Words } from '@/ui/Words';
import { describeExtra } from './describeExtra';
import { ExtrasToday } from './ExtrasToday';
import { FilterChips } from './FilterChips';
import { useExtras } from './useExtras';

const kinds: { title: string; value: Category | undefined }[] = [
  { title: 'Any', value: undefined },
  ...Object.entries(categories).map(([value, { title }]) => ({
    title,
    value: value as Category,
  })),
];

const times: { title: string; value: number | undefined }[] = [
  { title: 'Any', value: undefined },
  { title: '3 min', value: 3 },
  { title: '5 min', value: 5 },
  { title: '10 min', value: 10 },
];

/** Extra challenges for someone with Stretch+. */
export const ExtrasPicker = () => {
  const navigation = useAppNavigation();
  const today = getDay(now());
  const started = useStretch((state) => selectExtras(state, today));
  const [category, setCategory] = useState<Category>();
  const [minutes, setMinutes] = useState<number>();
  const [picked, setPicked] = useState<string>();
  const extras = useExtras({ category, minutes }, true);
  const chosen = extras.find(({ id }) => id === picked) ?? extras.at(0);
  const left = EXTRAS_A_DAY - started.length;

  const choose = useCallback(
    ({ id }: Challenge) =>
      () => {
        setPicked(id);
      },
    [],
  );

  const handleStart = useCallback(() => {
    if (!chosen) {
      return;
    }

    useStretch.getState().actions.startExtra(chosen.id, true);

    const entry = selectExtras(useStretch.getState(), getDay(now())).find(
      ({ challengeId }) => challengeId === chosen.id,
    );

    if (entry) {
      navigation.navigate('Challenge', { entryId: entry.id });
    }
  }, [chosen, navigation]);

  if (left <= 0) {
    return (
      <Page>
        <EmptyState
          detail="You’ve picked your three extras. There are three more tomorrow."
          icon="calendar-check"
          title="That’s plenty for one day"
        />
        <ExtrasToday entries={started} />
      </Page>
    );
  }

  return (
    <Page
      footer={
        chosen ? (
          <ActionButton
            onPress={handleStart}
            title="Take this one"
          />
        ) : undefined
      }
    >
      <Words
        color="mutedForeground"
        title={
          left === EXTRAS_A_DAY
            ? 'Take up to three a day, on top of today’s challenge.'
            : `You can take ${left} more today.`
        }
      />
      <ExtrasToday entries={started} />
      <FilterChips
        onChange={setCategory}
        options={kinds}
        title="What kind?"
        value={category}
      />
      <FilterChips
        onChange={setMinutes}
        options={times}
        title="How long, at most?"
        value={minutes}
      />
      {chosen ? (
        <View gap={spacing.$12}>
          <SectionTitle title="Pick one" />
          <View
            accessibilityLabel="Pick one"
            accessibilityRole="radiogroup"
            gap={spacing.$12}
          >
            {extras.map((challenge) => (
              <OptionTile
                checked={challenge === chosen}
                detail={describeExtra(challenge)}
                icon={categories[challenge.category].icon}
                iconColor={categories[challenge.category].color}
                key={challenge.id}
                onPress={choose(challenge)}
                role="radio"
                title={challenge.text}
              />
            ))}
          </View>
        </View>
      ) : (
        <EmptyState
          detail="Try another kind, or give it a little more time."
          title="Nothing new fits both"
        />
      )}
    </Page>
  );
};
