import { Touchable, useTheme, View } from '@shared/components';
import { radius } from '@/theme';
import { Words } from './Words';

type Properties = {
  readonly detail?: string;
  readonly isPicked: boolean;
  readonly note?: string;
  readonly onPress: () => void;
  readonly title: string;
};

/** One of a few things to pick from. */
export const Option = ({
  detail,
  isPicked,
  note,
  onPress,
  title,
}: Properties) => {
  const { colors } = useTheme();

  return (
    <Touchable
      accessibilityLabel={[title, detail, note]
        .filter((text) => text !== undefined)
        .join('. ')}
      accessibilityRole="radio"
      accessibilityState={{ checked: isPicked }}
      onPress={onPress}
      style={{
        alignItems: 'center',
        borderColor: isPicked ? colors.foreground : colors.input,
        borderRadius: radius.box,
        borderWidth: isPicked ? 2.5 : 1.5,
        flexDirection: 'row',
        gap: 14,
        minHeight: 62,
        paddingHorizontal: 16,
        paddingVertical: 10,
      }}
    >
      <View
        alignItems="center"
        borderColor={colors.foreground}
        borderRadius={11}
        borderWidth={2}
        height={22}
        justifyContent="center"
        width={22}
      >
        {isPicked ? (
          <View
            backgroundColor={colors.foreground}
            borderRadius={6}
            height={12}
            width={12}
          />
        ) : null}
      </View>
      <View flex={1}>
        <Words
          strong
          title={title}
        />
        {detail === undefined ? null : (
          <Words
            title={detail}
            variant="note"
          />
        )}
        {note === undefined ? null : (
          <Words
            color="mutedForeground"
            title={note}
            variant="note"
          />
        )}
      </View>
    </Touchable>
  );
};
