import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Fragment, type ReactNode } from 'react';
import { useTextSize } from './useTextSize';

type Properties = { readonly main: ReactNode; readonly second: ReactNode };

/**
The main action of a page and the quiet one after it. On a short screen they
share a line when both fit, which leaves more room for the page.
*/
export const FooterActions = ({ main, second }: Properties) => {
  const { isShort } = useTextSize();

  return isShort && second ? (
    <View
      alignItems="center"
      columnGap={spacing.$8}
      flexDirection="row"
      flexWrap="wrap"
    >
      {/* It takes nearly all the room, yet the second fills a line of its own. */}
      <View flexGrow={100}>{main}</View>
      <View flexGrow={1}>{second}</View>
    </View>
  ) : (
    <Fragment>
      {main}
      {second}
    </Fragment>
  );
};
