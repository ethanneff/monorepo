import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { type ReactNode } from 'react';
import { type LayoutChangeEvent } from 'react-native';
import { FooterActions } from './FooterActions';

type Properties = {
  readonly main?: ReactNode;
  readonly onLayout: (event: LayoutChangeEvent) => void;
  readonly second?: ReactNode;
};

/** The actions that gave up their place at the bottom of the screen. */
export const PageEnd = ({ main, onLayout, second }: Properties) =>
  main ? (
    <View
      gap={spacing.$4}
      onLayout={onLayout}
    >
      <FooterActions
        main={main}
        second={second}
      />
    </View>
  ) : (
    second
  );
