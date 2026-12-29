import { useTheme, View } from '@shared/components';
import { Words } from '@/ui/Words';
import { getShare, type ShortName } from './words';

export type Column = ShortName & {
  /** From 1 to 5, or missing when nothing was answered. */
  average: number | undefined;
  key: string;
  /** What a screen reader says for it. */
  label: string;
};

type Properties = {
  /** Oldest first, as time goes. */
  readonly columns: Column[];
  /** Whether each has room for its number. */
  readonly hasNumbers: boolean;
};

const HEIGHT = 96;
const WIDEST = 32;
const DOT = 8;

/** Time from left to right. The taller a column, the longer its days felt. */
export const Columns = ({ columns, hasNumbers }: Properties) => {
  const { colors, spacing } = useTheme();

  return (
    <View
      alignItems="flex-end"
      columnGap={spacing.$6}
      flexDirection="row"
    >
      {columns.map(({ average, begins = '', key, label, short }) => (
        <View
          accessibilityLabel={label}
          accessible
          alignItems="center"
          flex={1}
          gap={spacing.$4}
          key={key}
          maxWidth={spacing.$56}
        >
          {average === undefined ? (
            <View
              backgroundColor={colors.mutedForeground}
              borderRadius={DOT / 2}
              height={DOT}
              width={DOT}
            />
          ) : (
            <View
              alignItems="center"
              alignSelf="stretch"
              gap={spacing.$4}
            >
              {hasNumbers ? (
                <Words
                  color="foreground"
                  lines={1}
                  size="detail"
                  title={average.toFixed(1)}
                />
              ) : null}
              <View
                backgroundColor={colors.primary}
                borderRadius={spacing.$6}
                height={DOT + getShare(average) * (HEIGHT - DOT)}
                maxWidth={WIDEST}
                width="100%"
              />
            </View>
          )}
          {/* The columns beside one that begins something leave it their room. */}
          <View marginHorizontal={-spacing.$8}>
            <Words
              lines={1}
              size="detail"
              textAlign="center"
              title={short}
            />
            <Words
              lines={1}
              size="detail"
              textAlign="center"
              title={begins}
            />
          </View>
        </View>
      ))}
    </View>
  );
};
