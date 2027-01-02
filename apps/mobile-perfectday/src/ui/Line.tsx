import { View } from '@shared/components';
import { type ReactNode } from 'react';
import { useIsLarge } from './useIsLarge';

type Properties = {
  readonly children: ReactNode;
  readonly gap?: number;
};

/** Two things side by side, or under each other when text is large. */
export const Line = ({ children, gap = 12 }: Properties) => {
  const isLarge = useIsLarge();

  return (
    <View
      alignItems={isLarge ? 'stretch' : 'center'}
      flexDirection={isLarge ? 'column' : 'row'}
      gap={gap}
      paddingBottom={isLarge ? gap : 0}
    >
      {children}
    </View>
  );
};
