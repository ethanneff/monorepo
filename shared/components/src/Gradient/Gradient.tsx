'use client';

import { View, type ViewProperties } from '../View/View';

type Properties = ViewProperties & {
  /** Colors from the top left to the bottom right. */
  readonly stops: readonly string[];
};

export const Gradient = ({ children, stops, ...rest }: Properties) => {
  return (
    <View
      backgroundColor={stops[0]}
      backgroundImage={`linear-gradient(to bottom right, ${stops.join(', ')})`}
      // eslint-disable-next-line react/jsx-props-no-spreading
      {...rest}
    >
      {children}
    </View>
  );
};
