import { Touchable, useTheme, View } from '@shared/components';
import { Image } from 'expo-image';
import { type Category } from '@/types';
import { categories } from './categories';
import { formatDay } from './formatDay';
import { Glyph } from './Glyph';
import { useTextSize } from './useTextSize';
import { Words } from './Words';

type Properties = {
  readonly category: Category;
  readonly challenge: string;
  /** Such as 2026-12-28. */
  readonly day: string;
  readonly note?: string;
  readonly onPress: () => void;
  readonly photoUri?: string;
};

const PHOTO_SIZE = 80;

export const MemoryRow = ({
  category,
  challenge,
  day,
  note = '',
  onPress,
  photoUri,
}: Properties) => {
  const { borderRadius, colors, spacing } = useTheme();
  const { isLarge } = useTextSize();
  const { color, icon, title } = categories[category];
  const date = formatDay(day);
  const [firstLine] = note.trim().split('\n', 1);

  return (
    <Touchable
      accessibilityLabel={[
        `${date}.`,
        `${title}.`,
        challenge,
        firstLine,
        photoUri ? 'With a photo.' : '',
      ]
        .filter((part) => part !== '')
        .join(' ')}
      accessibilityRole="button"
      activeOpacity={0.6}
      onPress={onPress}
      style={{
        flexDirection: isLarge ? 'column' : 'row',
        gap: spacing.$16,
        paddingVertical: spacing.$12,
      }}
    >
      <View
        flex={isLarge ? undefined : 1}
        gap={spacing.$4}
      >
        <View
          alignItems={isLarge ? 'flex-start' : 'center'}
          flexDirection={isLarge ? 'column' : 'row'}
          gap={spacing.$6}
        >
          <Glyph
            color={colors[color]}
            name={icon}
            size="small"
          />
          <Words
            size="detail"
            style={{ flexShrink: 1 }}
            title={date}
          />
        </View>
        <Words
          lines={isLarge ? undefined : 3}
          size="strong"
          title={challenge}
        />
        {firstLine === '' ? null : (
          <Words
            color="mutedForeground"
            lines={isLarge ? undefined : 1}
            title={firstLine}
          />
        )}
      </View>
      {photoUri ? (
        <Image
          contentFit="cover"
          // An iPhone opens all of a camera photo otherwise. Wide, it needs that.
          enforceEarlyResizing={!isLarge}
          // A list uses its rows again, and would show the last photo until this one.
          recyclingKey={photoUri}
          source={{ uri: photoUri }}
          style={{
            backgroundColor: colors.muted,
            borderRadius: borderRadius.$12,
            height: isLarge ? PHOTO_SIZE * 2 : PHOTO_SIZE,
            width: isLarge ? '100%' : PHOTO_SIZE,
          }}
        />
      ) : null}
    </Touchable>
  );
};
