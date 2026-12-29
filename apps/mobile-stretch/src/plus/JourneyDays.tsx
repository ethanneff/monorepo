import { useTheme, View } from '@shared/components';
import { Glyph } from '@/ui/Glyph';
import { icons } from '@/ui/icons';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';

type Properties = { readonly done: number; readonly length: number };

/** A journey's days: done, next, and still to come. Words beside it say the same. */
export const JourneyDays = ({ done, length }: Properties) => {
  const { borderRadius, colors, spacing } = useTheme();
  const { isLarge } = useTextSize();
  const columns = isLarge ? 4 : 6;

  return (
    <View
      accessibilityElementsHidden
      flexDirection="row"
      flexWrap="wrap"
      importantForAccessibility="no-hide-descendants"
      margin={-spacing.$4}
    >
      {Array.from({ length }, (_, index) => index + 1).map((day) => {
        const isDone = day <= done;
        const isNext = day === done + 1;

        return (
          <View
            key={day}
            padding={spacing.$4}
            width={`${100 / columns}%`}
          >
            <View
              alignItems="center"
              backgroundColor={isDone ? colors.primary : colors.muted}
              borderColor={isNext ? colors.primary : 'transparent'}
              borderRadius={borderRadius.$12}
              borderWidth={2}
              height={isLarge ? spacing.$64 : spacing.$44}
              justifyContent="center"
            >
              {isDone ? (
                <Glyph
                  color={colors.primaryForeground}
                  name={icons.chosen}
                  size="small"
                />
              ) : (
                <Words
                  color={isNext ? 'foreground' : 'mutedForeground'}
                  size="detail"
                  title={String(day)}
                />
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
};
