import { View } from '@shared/components';
import { now } from '@shared/time';
import { useCallback, useEffect, useMemo } from 'react';
import { supabase } from '@/data/client';
import { getLibraryBlock, library } from '@/library/blocks';
import { type LibraryBlock } from '@/library/types';
import { useAppNavigation } from '@/navigation/routes';
import { Pet } from '@/pet/Pet';
import { getFirstBlock } from '@/rules/due';
import { hasStore } from '@/services';
import { ME } from '@/store/state';
import { useDay } from '@/store/store';
import { BigButton } from '@/ui/BigButton';
import { Field } from '@/ui/Field';
import { Page } from '@/ui/Page';
import { useIsShort } from '@/ui/useIsShort';
import { Words } from '@/ui/Words';

const PET_SIZE = 150;
const SMALL_PET = 96;
const NAME = 'Sunny';

const sayStart = ({ startsWhen }: LibraryBlock): string =>
  `It starts ${startsWhen.charAt(0).toLowerCase()}${startsWhen.slice(1)}. Today you can do it right away.`;

export const FirstVisitScreen = () => {
  const navigation = useAppNavigation();
  const isShort = useIsShort();
  const arrival = useDay((state) => state.arrival);
  // What was picked stays when the app closes before the start.
  const usual = useMemo(() => getFirstBlock(now()), []);
  const block = getLibraryBlock(arrival?.blockId ?? '') ?? usual;
  const petName = arrival?.petName ?? NAME;
  const other = library.find((known) => known.id !== block.id);
  const first = block.steps.filter(({ isCore }) => isCore);

  const otherId = other?.id;
  const swap = useCallback(() => {
    useDay.getState().actions.keepArrival({ blockId: otherId });
  }, [otherId]);
  const rename = useCallback((name: string) => {
    useDay.getState().actions.keepArrival({ petName: name });
  }, []);
  const hasBegun = useDay((state) => Object.hasOwn(state.profiles, ME));

  // Also when a backup arrives from the account while this page is open.
  useEffect(() => {
    if (hasBegun) {
      navigation.replace('Tabs');
    }
  }, [hasBegun, navigation]);

  const begin = useCallback(() => {
    useDay.getState().actions.begin(petName, block.id);
  }, [block.id, petName]);
  const signIn = useCallback(() => {
    navigation.navigate('SignIn');
  }, [navigation]);

  return (
    <Page
      bar={
        <BigButton
          label={`Start with ${block.name}`}
          onPress={begin}
        />
      }
      footer={
        <View gap={4}>
          {other ? (
            <BigButton
              label={`Start with ${other.name} instead`}
              onPress={swap}
              small
              tone="quiet"
            />
          ) : null}
        </View>
      }
      header={
        <View gap={10}>
          {supabase ? (
            <BigButton
              label="I already have an account"
              onPress={signIn}
              small
              tone="quiet"
            />
          ) : null}
          <Pet
            level={1}
            mood="calm"
            name="Your new friend"
            size={isShort ? SMALL_PET : PET_SIZE}
          />
          <Words
            align="center"
            title="A good day starts small"
            variant="hero"
          />
          <Words
            align="center"
            title="Tick two small steps, and your new friend grows. More steps join when you’re ready, until the whole day runs well."
          />
          <Field
            label="Your friend’s name"
            onChange={rename}
            start={petName}
          />
        </View>
      }
      kind="full"
    >
      <View gap={4}>
        <Words
          title={`Your first block: ${block.name}`}
          variant="section"
        />
        <Words
          color="mutedForeground"
          title={sayStart(block)}
        />
      </View>
      <View gap={6}>
        {first.map((step, index) => (
          <Words
            key={step.id}
            strong
            title={`${index + 1}. ${step.name}`}
          />
        ))}
      </View>
      {hasStore ? (
        <Words
          color="mutedForeground"
          title="One block is free for good. More come with Plus, once you want them."
          variant="note"
        />
      ) : null}
    </Page>
  );
};
