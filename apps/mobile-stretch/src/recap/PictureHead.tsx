import { View } from '@shared/components';
import { Image } from 'expo-image';
import { gradients } from '@/theme';
import { PictureText } from './PictureText';

type Properties = {
  readonly photoUri?: string;
  readonly title: string;
  readonly unit: number;
};

const PADDING = 28;
const PHOTO_HEIGHT = 270;
const [, FADE] = gradients.dusk;

/** The first line of the picture, over the photo when there is one. */
export const PictureHead = ({ photoUri, title, unit }: Properties) => (
  <View
    height={photoUri ? PHOTO_HEIGHT * unit : undefined}
    justifyContent="flex-end"
    paddingHorizontal={PADDING * unit}
    paddingTop={PADDING * unit}
  >
    {photoUri ? (
      <View absoluteFillObject>
        <Image
          contentFit="cover"
          source={{ uri: photoUri }}
          style={{ flex: 1 }}
          testID="picture-photo"
        />
        <View
          absoluteFillObject
          backgroundImage={`linear-gradient(to bottom, ${FADE}00 20%, ${FADE}b3 58%, ${FADE} 92%)`}
        />
      </View>
    ) : null}
    <PictureText
      isHeading
      lineHeight={1.15}
      size={32 * unit}
      title={title}
    />
  </View>
);
