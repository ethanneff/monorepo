import { Icon, View } from '@shared/components';
import { gradientForeground, gradients } from '@/theme';
import { categories } from '@/ui/categories';
import { Words } from '@/ui/Words';
import { type WeekDay } from './getWeekDays';
import { PictureText } from './PictureText';

type Properties = {
  readonly days: WeekDay[];
  /** One point of a picture, which is 360 wide. Leave it out in the app. */
  readonly unit?: number;
};

/** As wide as it is where there is room for seven and the gaps between them. */
const BAR = 36;
const GAP = 8;
const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const [, INK] = gradients.dusk;

/** Seven days, each as tall as it felt long. A day without anything new is a dot. */
export const WeekBars = ({ days, unit: given }: Properties) => {
  const unit = given ?? 1;

  return (
    <View
      alignItems="flex-end"
      columnGap={GAP * unit}
      flexDirection="row"
      justifyContent="space-between"
    >
      {days.map(({ category, day, length }, index) => (
        <View
          alignItems="center"
          flexBasis={BAR * unit}
          flexShrink={1}
          gap={8 * unit}
          key={day}
        >
          {length === undefined ? (
            <View
              backgroundColor={gradientForeground}
              borderRadius={4 * unit}
              height={8 * unit}
              opacity={0.6}
              width={8 * unit}
            />
          ) : (
            <View
              alignItems="center"
              backgroundColor={gradientForeground}
              borderRadius={18 * unit}
              height={(36 + (length - 1) * 23) * unit}
              justifyContent="flex-end"
              paddingBottom={8 * unit}
              width="100%"
            >
              {category ? (
                <Icon
                  color={INK}
                  name={categories[category].icon}
                  size={20 * unit}
                />
              ) : null}
            </View>
          )}
          {given === undefined ? (
            <Words
              isOnGradient
              size="detail"
              title={LETTERS[index]}
            />
          ) : (
            <PictureText
              size={13 * unit}
              title={LETTERS[index]}
            />
          )}
        </View>
      ))}
    </View>
  );
};
