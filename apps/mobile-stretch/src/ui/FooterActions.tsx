import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Fragment, type ReactNode } from 'react';
import { useTextSize } from './useTextSize';

type Properties = { readonly main: ReactNode; readonly second: ReactNode };

/**
The main action of a page and the quiet one after it, for `footer`. On a short
screen they share a line when both fit, which leaves more room for the page.
*/
export const FooterActions = ({ main, second }: Properties) => {
  const { isShort } = useTextSize();

  return isShort ? (
    <View
      alignItems="center"
      columnGap={spacing.$8}
      flexDirection="row"
      flexWrap="wrap"
    >
      <View flexGrow={1}>{main}</View>
      {/* Hardly grows beside the main action, and fills a line of its own. */}
      <View flexGrow={0.01}>{second}</View>
    </View>
  ) : (
    <Fragment>
      {main}
      {second}
    </Fragment>
  );
};
