import { Touchable } from '@shared/components';
import { spacing } from '@shared/utils';
import { Words } from './Words';

export type Action = {
  readonly onPress: () => void;
  readonly title: string;
};

type Properties = Action & {
  /** Tells apart actions with the same title. It starts with that title. */
  readonly accessibilityLabel?: string;
};

/** A quiet action inside a part. */
export const TextAction = ({
  accessibilityLabel,
  onPress,
  title,
}: Properties) => (
  <Touchable
    accessibilityLabel={accessibilityLabel ?? title}
    accessibilityRole="button"
    activeOpacity={0.6}
    onPress={onPress}
    style={{
      justifyContent: 'center',
      minHeight: spacing.$48,
      minWidth: spacing.$48,
      // Two lines of large text would touch the edge of what they are in.
      paddingVertical: spacing.$8,
    }}
  >
    <Words
      color="primary"
      size="strong"
      title={title}
    />
  </Touchable>
);
