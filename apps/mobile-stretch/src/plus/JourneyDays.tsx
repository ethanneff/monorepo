import { useTheme, View } from '@shared/components';
import { Glyph } from '@/ui/Glyph';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';

type Properties = { readonly done: number; readonly length: number };

/** A journey's days: done, next, and still to come. The title above says it in words. */
export const JourneyDays = ({ done, length }: Properties) => {
  const { borderRadius, colors, spacing } = useTheme();
  const { isLarge } = useTextSize();
  const size = isLarge ? spacing.$64 : spacing.$44;

  return (
    <View
      accessibilityElementsHidden
      flexDirection="row"
      flexWrap="wrap"
      gap={spacing.$12}
      importantForAccessibility="no-hide-descendants"
    >
      {Array.from({ length }, (_, index) => index + 1).map((day) => {
        const isDone = day <= done;
        const isNext = day === done + 1;

        return (
          <View
            alignItems="center"
            backgroundColor={isDone ? colors.primary : colors.muted}
            borderColor={isNext ? colors.primary : 'transparent'}
            borderRadius={borderRadius.$12}
            borderWidth={2}
            height={size}
            justifyContent="center"
            key={day}
            width={size}
          >
            {isDone ? (
              <Glyph
                color={colors.primaryForeground}
                name="check"
                size={20}
              />
            ) : (
              <Words
                color={isNext ? 'foreground' : 'mutedForeground'}
                size="detail"
                title={String(day)}
              />
            )}
          </View>
        );
      })}
    </View>
  );
};
