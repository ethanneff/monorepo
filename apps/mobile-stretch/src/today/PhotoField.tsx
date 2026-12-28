import { useTheme, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Image } from 'expo-image';
import { useCallback } from 'react';
import { Linking } from 'react-native';
import { ListRow } from '@/ui/ListRow';
import { Notice } from '@/ui/Notice';
import { TextAction } from '@/ui/TextAction';
import { Words } from '@/ui/Words';
import { type usePhoto } from './usePhoto';

type Properties = Omit<ReturnType<typeof usePhoto>, 'uri'> & {
  readonly uri?: string;
};

const problems = {
  camera: 'The camera didn’t open. You can choose a photo instead.',
  cameraDenied: 'Stretch isn’t allowed to use the camera.',
  library: 'Your photos didn’t open. Try once more.',
};

export const PhotoField = ({
  choose,
  problem,
  remove,
  take,
  uri,
}: Properties) => {
  const { borderRadius, colors } = useTheme();

  const handleSettings = useCallback(() => {
    void Linking.openSettings();
  }, []);

  if (uri) {
    return (
      <View>
        <Image
          accessibilityLabel="Your photo"
          accessible
          contentFit="cover"
          source={{ uri }}
          style={{
            aspectRatio: 4 / 3,
            backgroundColor: colors.muted,
            borderRadius: borderRadius.$16,
            width: '100%',
          }}
        />
        <TextAction
          onPress={remove}
          title="Remove the photo"
        />
      </View>
    );
  }

  return (
    <View>
      {problem ? (
        <View paddingBottom={spacing.$8}>
          <Notice
            action={
              problem === 'cameraDenied'
                ? { onPress: handleSettings, title: 'Open Settings' }
                : undefined
            }
            text={problems[problem]}
            tone="error"
          />
        </View>
      ) : null}
      <ListRow
        icon="camera-outline"
        onPress={take}
        title="Take a photo"
      />
      <ListRow
        icon="image-outline"
        onPress={choose}
        title="Choose a photo"
      />
      <Words
        size="detail"
        title="Photos stay on this phone."
      />
    </View>
  );
};
