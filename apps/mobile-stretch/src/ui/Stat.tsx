import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useTextSize } from './useTextSize';
import { Words } from './Words';

type Properties = {
  readonly isOnGradient?: boolean;
  /** Finishes the sentence the number starts, such as "days in a row". */
  readonly label: string;
  readonly value: number | string;
};

/** Put several in a shared `Row`. They share its width, and stack at large text. */
export const Stat = ({ isOnGradient, label, value }: Properties) => {
  const { isLarge } = useTextSize();

  return (
    <View
      accessibilityLabel={`${value} ${label}`}
      accessible
      flexBasis={isLarge ? '100%' : 88}
      flexGrow={1}
      paddingBottom={isLarge ? spacing.$12 : 0}
    >
      <Words
        isOnGradient={isOnGradient}
        size="number"
        title={String(value)}
      />
      <Words
        isOnGradient={isOnGradient}
        size="detail"
        title={label}
      />
    </View>
  );
};
