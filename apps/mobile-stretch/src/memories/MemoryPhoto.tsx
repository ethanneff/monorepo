import { useTheme, View } from '@shared/components';
import { Image, type ImageLoadEventData } from 'expo-image';
import { useCallback, useState } from 'react';
import { getPhotoUri } from '@/store/photos';

/** As wide as the page, and never taller than it is wide. */
const TALLEST = 1;
const START = 3 / 4;
const RADIUS = 28;

export const MemoryPhoto = ({ name }: { readonly name: string }) => {
  const { colors } = useTheme();
  const [height, setHeight] = useState(START);

  const handleLoad = useCallback(({ source }: ImageLoadEventData) => {
    setHeight(Math.min(TALLEST, source.height / source.width));
  }, []);

  return (
    <View
      accessibilityLabel="Your photo"
      accessibilityRole="image"
      accessible
      borderCurve="continuous"
      borderRadius={RADIUS}
      overflow="hidden"
    >
      <Image
        contentFit="cover"
        onLoad={handleLoad}
        source={{ uri: getPhotoUri(name) }}
        style={{ aspectRatio: 1 / height, backgroundColor: colors.muted }}
      />
    </View>
  );
};
