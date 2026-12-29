import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useMemo, useState } from 'react';
import { now } from '@/clock';
import { useAppNavigation } from '@/navigation/routes';
import { getDay } from '@/rules/days';
import { EXTRAS_A_DAY } from '@/rules/limits';
import { selectExtras } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { type Category } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { categories } from '@/ui/categories';
import { ChangeAnnouncement } from '@/ui/ChangeAnnouncement';
import { EmptyState } from '@/ui/EmptyState';
import { icons } from '@/ui/icons';
import { Page } from '@/ui/Page';
import { Words } from '@/ui/Words';
import { getExtraText } from './describeExtra';
import { getGroups } from './extrasCopy';
import { ExtrasGroups } from './ExtrasGroups';
import { ExtrasToday } from './ExtrasToday';
import { FilterChips } from './FilterChips';
import { useExtras } from './useExtras';

const kinds: { title: string; value: Category | undefined }[] = [
  { title: 'Any kind', value: undefined },
  ...Object.entries(categories).map(([value, { title }]) => ({
    title,
    value: value as Category,
  })),
];

const times: { title: string; value: number | undefined }[] = [
  { title: 'Any length', value: undefined },
  { title: 'Up to 3 min', value: 3 },
  { title: 'Up to 5 min', value: 5 },
  { title: 'Up to 10 min', value: 10 },
];

/** Extra challenges for someone with Stretch+. */
export const ExtrasPicker = () => {
  const navigation = useAppNavigation();
  const today = getDay(now());
  const started = useStretch((state) => selectExtras(state, today));
  const [category, setCategory] = useState<Category>();
  const [minutes, setMinutes] = useState<number>();
  const [picked, setPicked] = useState<string>();
  const prefersEasier = useStretch((state) => state.prefersEasier);
  const offer = useExtras({ category, minutes }, true);
  const { extras, groups } = useMemo(() => {
    const found = getGroups(offer);

    return {
      extras: found.flatMap(({ challenges }) => challenges),
      groups: found,
    };
  }, [offer]);
  const hasFilter = category !== undefined || minutes !== undefined;
  const chosen = extras.find(({ id }) => id === picked) ?? extras.at(0);
  const chosenId = chosen?.id;
  const left = EXTRAS_A_DAY - started.length;

  const handleReset = useCallback(() => {
    setCategory(undefined);
    setMinutes(undefined);
  }, []);

  const handleStart = useCallback(() => {
    if (chosenId === undefined) {
      return;
    }

    useStretch.getState().actions.startExtra(chosenId, true);

    const entry = selectExtras(useStretch.getState(), getDay(now())).find(
      ({ challengeId }) => challengeId === chosenId,
    );

    if (entry) {
      navigation.navigate('Challenge', { entryId: entry.id });
    }
  }, [chosenId, navigation]);

  if (left <= 0) {
    return (
      <Page>
        <EmptyState
          detail="You’ve picked your three extras. There are three more tomorrow."
          icon={icons.someDay}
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
            : `You can take ${left} more today. What you took is below.`
        }
      />
      <View gap={spacing.$8}>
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
      </View>
      {chosen ? (
        <ExtrasGroups
          chosen={chosen}
          groups={groups}
          onChoose={setPicked}
        />
      ) : (
        <EmptyState
          action={
            hasFilter
              ? { onPress: handleReset, title: 'Show every kind and length' }
              : undefined
          }
          detail={
            hasFilter
              ? 'There can be more of another kind, or with a little more time.'
              : 'What you did comes back after a while, and there’s a new challenge every day.'
          }
          title={
            hasFilter ? 'Nothing fits that right now' : 'That’s all for now'
          }
        />
      )}
      <ChangeAnnouncement
        text={
          chosen
            ? `${extras.length} to pick from. First: ${getExtraText(extras[0], prefersEasier)}`
            : 'Nothing fits that right now'
        }
      />
      <ExtrasToday entries={started} />
    </Page>
  );
};
