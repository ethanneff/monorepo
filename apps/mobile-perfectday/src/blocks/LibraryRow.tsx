import { Icon, Touchable, useTheme, View } from '@shared/components';
import { useCallback } from 'react';
import { type LibraryBlock } from '@/library/types';
import { useAppNavigation } from '@/navigation/routes';
import { useDay } from '@/store/store';
import { radius } from '@/theme';
import { count } from '@/ui/format';
import { Words } from '@/ui/Words';

/** A ready-made block in the list of all. It opens the block, started or not. */
export const LibraryRow = ({ block }: { readonly block: LibraryBlock }) => {
  const { id, name, steps, why } = block;
  const { colors } = useTheme();
  const navigation = useAppNavigation();
  const isUsed = useDay(
    ({ blocks }) => Object.hasOwn(blocks, id) && blocks[id].state !== 'removed',
  );
  const detail = isUsed ? 'In your day' : count(steps.length, 'step');
  const open = useCallback(() => {
    if (isUsed) {
      navigation.navigate('Block', { blockId: id });
    } else {
      navigation.navigate('ReadyBlock', { id });
    }
  }, [id, isUsed, navigation]);

  return (
    <Touchable
      accessibilityLabel={`${name}. ${detail}. ${why}`}
      accessibilityRole="button"
      onPress={open}
      style={{
        alignItems: 'center',
        borderColor: colors.input,
        borderRadius: radius.box,
        borderWidth: 1.5,
        flexDirection: 'row',
        gap: 12,
        minHeight: 64,
        paddingHorizontal: 16,
        paddingVertical: 10,
      }}
    >
      <View
        flex={1}
        gap={2}
      >
        <Words
          strong
          title={name}
          variant="label"
        />
        <Words
          color="mutedForeground"
          title={why}
          variant="note"
        />
        <Words
          color={isUsed ? 'accent' : 'mutedForeground'}
          strong={isUsed}
          title={detail}
          variant="note"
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
