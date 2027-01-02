import { View } from '@shared/components';
import { useCallback } from 'react';
import { describeBlock } from '@/library/texts';
import { useAppNavigation } from '@/navigation/routes';
import { getBlocksLeft, getNewestBlock } from '@/rules/ramp';
import { useDay } from '@/store/store';
import { PetHeader } from '@/today/PetHeader';
import { BigButton } from '@/ui/BigButton';
import { Page } from '@/ui/Page';
import { Words } from '@/ui/Words';
import { LibraryRow } from './LibraryRow';

const PET_SIZE = 120;
/** More than a few to choose from makes people choose none. */
const MOST = 3;

/** Picks one more block: a ready-made one, or the person's own. */
export const NextBlockScreen = () => {
  const state = useDay();
  const navigation = useAppNavigation();
  const left = getBlocksLeft(state).slice(0, MOST);
  const newest = getNewestBlock(state);

  const make = useCallback(() => {
    navigation.navigate('MakeBlock');
  }, [navigation]);
  const seeAll = useCallback(() => {
    navigation.navigate('Library');
  }, [navigation]);
  const wait = useCallback(() => {
    useDay.getState().actions.waitWithBlock();
    navigation.goBack();
  }, [navigation]);

  return (
    <Page
      footer={
        <View gap={4}>
          {newest ? (
            <BigButton
              hint="Not yet. Ask me again in a week."
              label="Not yet"
              onPress={wait}
              small
              tone="quiet"
            />
          ) : null}
        </View>
      }
      header={
        <PetHeader
          fallback="One more block"
          mood="happy"
          note="A new block starts with its first few steps."
          size={PET_SIZE}
          title={
            newest
              ? `${describeBlock(newest).name} runs well`
              : 'Pick a block to begin'
          }
        />
      }
    >
      {left.length === 0 ? (
        <Words title="You use every ready-made block there is so far." />
      ) : (
        <View gap={10}>
          <Words
            title="Good next blocks"
            variant="section"
          />
          {left.map((block) => (
            <LibraryRow
              block={block}
              key={block.id}
            />
          ))}
        </View>
      )}
      <BigButton
        label="See all blocks"
        onPress={seeAll}
        small
        tone="line"
      />
      <BigButton
        label="Make my own block"
        onPress={make}
        small
        tone="line"
      />
    </Page>
  );
};
