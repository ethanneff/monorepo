import { Icon, Touchable, useTheme, View } from '@shared/components';
import { useCallback } from 'react';
import { describeBlock } from '@/library/texts';
import { useAppNavigation } from '@/navigation/routes';
import { getBlockDay, getSteps } from '@/rules/blocks';
import { getWeekdays } from '@/rules/pace';
import { countLately } from '@/rules/ramp';
import { useDay } from '@/store/store';
import { radius } from '@/theme';
import { type Block } from '@/types';
import { Check } from '@/ui/Check';
import { count, formatMinutes, formatWeekdays } from '@/ui/format';
import { useIsLarge } from '@/ui/useIsLarge';
import { Words } from '@/ui/Words';

type Properties = {
  readonly block: Block;
  readonly isDue: boolean;
  readonly today: string;
};

/** A block in the list of the day. */
export const BlockRow = ({ block, isDue, today }: Properties) => {
  const state = useDay();
  const { colors } = useTheme();
  const isLarge = useIsLarge();
  const navigation = useAppNavigation();
  const { name } = describeBlock(block);
  const isDone = getBlockDay(state, block.id, today)?.isDone === true;
  const size = count(getSteps(state, block.id).length, 'step');
  const steps = `Around ${formatMinutes(block.position)}, ${size}`;
  const lately = countLately(state, block.id, today);
  const weekdays = getWeekdays(block);
  const progress =
    block.state === 'learning' && lately > 0
      ? `${steps}, ${lately} of the last 14 days`
      : steps;
  const detail = weekdays ? `${steps}, ${formatWeekdays(weekdays)}` : progress;
  const color = isDue ? 'primaryForeground' : 'foreground';
  const open = useCallback(() => {
    navigation.navigate('Block', { blockId: block.id });
  }, [block.id, navigation]);

  return (
    <Touchable
      accessibilityLabel={[
        name,
        detail,
        ...(isDone ? ['Done today'] : []),
        ...(isDue ? ['Due now'] : []),
      ].join('. ')}
      accessibilityRole="button"
      onPress={open}
      style={{
        alignItems: isLarge ? 'flex-start' : 'center',
        backgroundColor: isDue ? colors.primary : colors.card,
        borderColor: isDue ? colors.primary : colors.input,
        borderRadius: radius.box,
        borderWidth: 1.5,
        flexDirection: isLarge ? 'column' : 'row',
        gap: 14,
        minHeight: 64,
        paddingHorizontal: 16,
        paddingVertical: 10,
      }}
    >
      {isDone ? <Check isDone /> : null}
      <View
        flexGrow={1}
        flexShrink={1}
      >
        <Words
          color={color}
          strong
          title={name}
          variant="label"
        />
        <Words
          color={color}
          title={detail}
          variant="note"
        />
      </View>
      {isDue ? (
        <Words
          color={color}
          strong
          title="Start"
        />
      ) : (
        <Icon
          color={colors.mutedForeground}
          name="chevron-right"
          size={22}
        />
      )}
    </Touchable>
  );
};
