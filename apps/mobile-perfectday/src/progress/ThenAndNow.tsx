import { useTheme, View } from '@shared/components';
import { type Span } from '@/rules/progress';
import { radius } from '@/theme';
import { Words } from '@/ui/Words';
import { WeekBox } from './WeekBox';

/** The first week beside the last seven days. */
export const ThenAndNow = ({
  weeks,
}: {
  readonly weeks: { first: Span; now: Span };
}) => {
  const { colors } = useTheme();

  return (
    <View gap={10}>
      <Words
        title="Then and now"
        variant="section"
      />
      <View
        borderColor={colors.border}
        borderRadius={radius.box}
        borderWidth={1.5}
        flexDirection="row"
        flexWrap="wrap"
        gap={16}
        padding={16}
      >
        <WeekBox
          span={weeks.first}
          title="First week"
        />
        <WeekBox
          span={weeks.now}
          title="Last 7 days"
        />
      </View>
    </View>
  );
};
