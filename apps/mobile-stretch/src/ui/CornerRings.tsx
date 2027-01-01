import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useState } from 'react';
import { type LayoutChangeEvent } from 'react-native';
import { FaintRings } from './FaintRings';
import { faintRings } from './rings';

/** How much of them reaches up from the bottom of the card. */
const SHARE = 0.75;
/** With less room they would be too small to be the app's own sign. */
const LEAST_ROOM = 120;

/**
The room under the words of a card, with faint rings in its corner. They shrink
to fit it, and a card with little room has none, so they never cross a word.
*/
export const CornerRings = () => {
  const [room, setRoom] = useState(0);

  const handleLayout = useCallback(({ nativeEvent }: LayoutChangeEvent) => {
    setRoom(nativeEvent.layout.height);
  }, []);

  return (
    <View
      flexGrow={1}
      // Without room it takes none, not even the gap before it.
      marginTop={-spacing.$16}
      onLayout={handleLayout}
    >
      {room < LEAST_ROOM ? null : (
        <FaintRings width={Math.min(faintRings[0], room / SHARE)} />
      )}
    </View>
  );
};
