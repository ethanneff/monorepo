import { View } from '@shared/components';
import { useCallback, useState } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { Pet } from '@/pet/Pet';
import { LegalLinks } from '@/plus/LegalLinks';
import { PlusLine } from '@/plus/PlusLine';
import { getBlocks, getDoneDays } from '@/rules/blocks';
import { countPoints, getLevel } from '@/rules/level';
import { ME } from '@/store/state';
import { useDay } from '@/store/store';
import { BigButton } from '@/ui/BigButton';
import { Field } from '@/ui/Field';
import { count } from '@/ui/format';
import { Page } from '@/ui/Page';
import { shareText } from '@/ui/share';
import { Switch } from '@/ui/Switch';
import { Words } from '@/ui/Words';
import { Account } from './Account';
import { ReminderLine } from './ReminderLine';
import { writeCopy } from './writeCopy';

const PET_SIZE = 130;

/** The pet, reminders, the account, and the way out. */
export const YouPage = () => {
  const state = useDay();
  const navigation = useAppNavigation();
  const profile = state.profiles[ME];
  const [name, setName] = useState(profile.petName);
  const done = getDoneDays(state).length;

  const rename = useCallback(() => {
    useDay.getState().actions.editPet({ petName: name });
  }, [name]);
  const toggle = useCallback(() => {
    useDay.getState().actions.editPet({ hasPet: !profile.hasPet });
  }, [profile.hasPet]);
  const copy = useCallback(() => {
    shareText('best-day-yet.txt', writeCopy(useDay.getState()));
  }, []);
  const remove = useCallback(() => {
    navigation.navigate('DeleteAll');
  }, [navigation]);

  return (
    <Page
      header={
        <View gap={8}>
          {profile.hasPet ? (
            <Pet
              level={getLevel(countPoints(state)).level}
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
            title={`Level ${getLevel(countPoints(state)).level}, with ${count(done, 'finished block')}`}
          />
        </View>
      }
      kind="tab"
    >
      <Account />
      <PlusLine />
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
      <Switch
        detail="Without it you get plain checklists. Your level stays."
        isOn={profile.hasPet}
        label="Show the pet"
        onPress={toggle}
      />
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
      <Words
        title="Your data"
        variant="section"
      />
      <Words
        color="mutedForeground"
        title="What you write stays on this phone, and in your own backup if you sign in. The app counts nothing and sends no reports. It gives no medical advice. Ask a doctor about your health."
        variant="note"
      />
      <BigButton
        label="Get a copy of my days"
        onPress={copy}
        small
        tone="line"
      />
      <BigButton
        label="Delete everything"
        onPress={remove}
        small
        tone="danger"
      />
      <LegalLinks />
    </Page>
  );
};
