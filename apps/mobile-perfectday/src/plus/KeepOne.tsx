import { View } from '@shared/components';
import { useCallback, useState } from 'react';
import { describeBlock } from '@/library/texts';
import { useAppNavigation } from '@/navigation/routes';
import { getBlocks } from '@/rules/blocks';
import { useDay } from '@/store/store';
import { BigButton } from '@/ui/BigButton';
import { Page } from '@/ui/Page';
import { Words } from '@/ui/Words';
import { KeepOption } from './KeepOption';

/** After Plus ended: which block goes on. Nothing is deleted. */
export const KeepOne = () => {
  const navigation = useAppNavigation();
  const state = useDay();
  const blocks = getBlocks(state);
  const [picked, setPicked] = useState(blocks[0].id);
  const keep = useCallback(() => {
    useDay.getState().actions.keepOnly(picked);
  }, [picked]);
  const open = useCallback(() => {
    navigation.navigate('Plus');
  }, [navigation]);

  return (
    <Page
      footer={
        <View gap={4}>
          <BigButton
            label={`Go on with ${describeBlock(state.blocks[picked]).name}`}
            onPress={keep}
          />
          <BigButton
            label="Keep them all with Plus"
            onPress={open}
            small
            tone="quiet"
          />
        </View>
      }
      header={
        <View gap={4}>
          <Words
            title="Plus has ended"
            variant="hero"
          />
          <Words title="Pick the block that goes on. The others wait, with all their days and your level." />
        </View>
      }
      kind="tab"
    >
      {blocks.map((block) => (
        <KeepOption
          block={block}
          isPicked={block.id === picked}
          key={block.id}
          onPick={setPicked}
        />
      ))}
    </Page>
  );
};
