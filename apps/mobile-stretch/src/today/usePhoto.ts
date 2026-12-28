import {
  type ImagePickerOptions,
  type ImagePickerResult,
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
} from 'expo-image-picker';
import { useCallback, useRef, useState } from 'react';

const options: ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };

/** A photo from the camera or the library. Only the camera asks, once chosen. */
export const usePhoto = () => {
  type Problem = 'camera' | 'cameraDenied' | 'library';
  const [uri, setUri] = useState<string>();
  const [problem, setProblem] = useState<Problem>();
  const busyRef = useRef(false);

  const finish = useCallback(() => {
    busyRef.current = false;
  }, []);

  const pick = useCallback(
    async (
      source: 'camera' | 'library',
      launch: () => Promise<ImagePickerResult | undefined>,
    ) => {
      // A second quick tap would open the picker twice.
      if (busyRef.current) {
        return;
      }

      busyRef.current = true;
      setProblem(undefined);

      try {
        const result = await launch();

        if (!result) {
          setProblem('cameraDenied');
        } else if (!result.canceled) {
          setUri(result.assets[0].uri);
        }
      } catch {
        setProblem(source);
      } finally {
        finish();
      }
    },
    [finish],
  );

  const take = useCallback(() => {
    void pick('camera', async () => {
      const { granted } = await requestCameraPermissionsAsync();

      return granted ? launchCameraAsync(options) : undefined;
    });
  }, [pick]);

  const choose = useCallback(() => {
    void pick('library', () => launchImageLibraryAsync(options));
  }, [pick]);

  const remove = useCallback(() => {
    setUri(undefined);
  }, []);

  return { choose, problem, remove, take, uri };
};
