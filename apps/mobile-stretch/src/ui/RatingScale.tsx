import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { type Rating } from '@/types';
import { RatingStep } from './RatingStep';
import { useTextSize } from './useTextSize';
import { Words } from './Words';

type Properties = {
  /** The question. It is read out, not shown, so show it above the scale. */
  readonly accessibilityLabel: string;
  /** What the longest step means, such as "Much longer". */
  readonly high: string;
  /** What the shortest step means, such as "It flew by". */
  readonly low: string;
  readonly onChange: (value: Rating) => void;
  readonly value?: Rating;
};

const ratings: Rating[] = [1, 2, 3, 4, 5];

/** Five days, each longer than the one before. One tap answers. */
export const RatingScale = ({
  accessibilityLabel,
  high,
  low,
  onChange,
  value,
}: Properties) => {
  const { isLarge } = useTextSize();
  const ends: Partial<Record<Rating, string>> = { 1: low, 5: high };

  const lowWords = (
    <Words
      size="detail"
      style={{ flexShrink: 1 }}
      title={low}
    />
  );

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="radiogroup"
      gap={spacing.$8}
    >
      {isLarge ? lowWords : null}
      <View
        flexDirection="row"
        gap={spacing.$8}
      >
        {ratings.map((rating) => (
          <RatingStep
            isChecked={rating === value}
            key={rating}
            meaning={ends[rating]}
            onChange={onChange}
            value={rating}
          />
        ))}
      </View>
      <View
        flexDirection="row"
        gap={spacing.$16}
        justifyContent={isLarge ? 'flex-end' : 'space-between'}
      >
        {isLarge ? null : lowWords}
        <Words
          size="detail"
          style={{ flexShrink: 1 }}
          textAlign="right"
          title={high}
        />
      </View>
    </View>
  );
};
