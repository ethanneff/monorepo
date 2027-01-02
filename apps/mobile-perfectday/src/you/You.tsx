import { Toggle, View } from '@shared/components';
import { useCallback, useState } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { Pet } from '@/pet/Pet';
import { getBlocks, getDoneDays } from '@/rules/blocks';
import { getLevel } from '@/rules/level';
import { ME } from '@/store/state';
import { useDay } from '@/store/store';
import { BigButton } from '@/ui/BigButton';
import { Field } from '@/ui/Field';
import { count, formatDay } from '@/ui/format';
import { Page } from '@/ui/Page';
import { Words } from '@/ui/Words';
import { Account } from './Account';
import { ReminderLine } from './ReminderLine';

const PET_SIZE = 130;
const REVIEWS = 8;

/** The pet, reminders, past reviews, the account, and the way out. */
export const YouScreen = () => {
  const state = useDay();
  const navigation = useAppNavigation();
  const profile = state.profiles[ME];
  const [name, setName] = useState(profile.petName);
  const done = getDoneDays(state).length;
  const reviews = Object.values(state.reviews)
    .filter(({ finishedAt }) => finishedAt !== undefined)
    .sort((a, b) => b.week.localeCompare(a.week))
    .slice(0, REVIEWS);

  const rename = useCallback(() => {
    useDay.getState().actions.editPet({ petName: name });
  }, [name]);
  const toggle = useCallback(() => {
    useDay.getState().actions.editPet({ hasPet: !profile.hasPet });
  }, [profile.hasPet]);
  const remove = useCallback(() => {
    navigation.navigate('DeleteAll');
  }, [navigation]);

  return (
    <Page
      header={
        <View gap={8}>
          {profile.hasPet ? (
            <Pet
              level={getLevel(done).level}
              mood="calm"
              name={profile.petName}
              size={PET_SIZE}
            />
          ) : null}
          <Words
            align={profile.hasPet ? 'center' : 'left'}
            title={profile.hasPet ? profile.petName : 'You'}
            variant="hero"
          />
          <Words
            align={profile.hasPet ? 'center' : 'left'}
            title={`Level ${getLevel(done).level}, with ${count(done, 'finished block')}`}
          />
        </View>
      }
    >
      <Account />
      <Words
        title="Your pet"
        variant="section"
      />
      <Field
        label="Its name"
        onChange={setName}
        start={profile.petName}
      />
      {name.trim() === '' || name === profile.petName ? null : (
        <BigButton
          label="Save the name"
          onPress={rename}
          small
        />
      )}
      <View
        alignItems="center"
        flexDirection="row"
        gap={12}
      >
        <View flex={1}>
          <Words
            strong
            title="Show the pet"
          />
          <Words
            color="mutedForeground"
            title="Without it you get plain checklists. Your level stays."
            variant="note"
          />
        </View>
        <Toggle
          accessibilityLabel="Show the pet"
          checked={profile.hasPet}
          onPress={toggle}
          size={24}
        />
      </View>
      <Words
        title="Reminders"
        variant="section"
      />
      {getBlocks(state).map(({ id }) => (
        <ReminderLine
          blockId={id}
          key={id}
        />
      ))}
      {reviews.length === 0 ? null : (
        <View gap={6}>
          <Words
            title="Past reviews"
            variant="section"
          />
          {reviews.map(({ week }) => {
            const changes = Object.values(state.choices).filter(
              (choice) => choice.week === week && choice.choice !== 'keep',
            ).length;

            return (
              <View
                flexDirection="row"
                gap={12}
                justifyContent="space-between"
                key={week}
              >
                <Words
                  grow
                  title={`Week of ${formatDay(week)}`}
                />
                <Words
                  color="mutedForeground"
                  title={changes === 0 ? 'Kept' : count(changes, 'change')}
                />
              </View>
            );
          })}
        </View>
      )}
      <Words
        title="Your data"
        variant="section"
      />
      <Words
        color="mutedForeground"
        title="What you write stays on this phone, and in your own backup if you sign in. The app counts nothing and sends no reports. It gives no medical advice."
        variant="note"
      />
      <BigButton
        label="Delete everything"
        onPress={remove}
        small
        tone="danger"
      />
    </Page>
  );
};
