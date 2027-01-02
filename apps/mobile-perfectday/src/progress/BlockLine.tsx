import { Icon, Touchable, useTheme, View } from '@shared/components';
import { useCallback } from 'react';
import { describeBlock } from '@/library/texts';
import { useAppNavigation } from '@/navigation/routes';
import { useDay } from '@/store/store';
import { type Block } from '@/types';
import { countBlock } from './count';
import { CountLine } from './CountLine';

/** One block's last four weeks. It opens the same for each step. */
export const BlockLine = ({
  block,
  today,
}: {
  readonly block: Block;
  readonly today: string;
}) => {
  const { colors } = useTheme();
  const state = useDay();
  const navigation = useAppNavigation();
  const { done, of } = countBlock(state, block, today);
  const { name } = describeBlock(block);
  const open = useCallback(() => {
    navigation.navigate('History', { blockId: block.id });
  }, [block.id, navigation]);

  return (
    <Touchable
      accessibilityLabel={`${name}, done ${done} of ${of}. See each step`}
      accessibilityRole="button"
      onPress={open}
      style={{
        alignItems: 'center',
        flexDirection: 'row',
        gap: 10,
        minHeight: 52,
      }}
    >
      <View flex={1}>
        <CountLine
          done={done}
          name={name}
          of={of}
        />
      </View>
      <Icon
        color={colors.mutedForeground}
        name="chevron-right"
        size={22}
      />
    </Touchable>
  );
};
