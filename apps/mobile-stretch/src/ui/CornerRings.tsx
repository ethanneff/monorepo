import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useState } from 'react';
import { type LayoutChangeEvent } from 'react-native';
import { FaintRings } from './FaintRings';
import { faintRings } from './rings';

/** How far they reach up from the bottom of the card. */
const ROOM = faintRings[0] * 0.75;

/**
The room under the words of a card, with faint rings in its corner when it is
tall. A card with less room has none, so they never cross a word.
*/
export const CornerRings = () => {
  const [hasRoom, setHasRoom] = useState(false);

  const handleLayout = useCallback(({ nativeEvent }: LayoutChangeEvent) => {
    setHasRoom(nativeEvent.layout.height >= ROOM);
  }, []);

  return (
    <View
      flexGrow={1}
      // Without room it takes none, not even the gap before it.
      marginTop={-spacing.$16}
      onLayout={handleLayout}
    >
      {hasRoom ? <FaintRings /> : null}
    </View>
  );
};
