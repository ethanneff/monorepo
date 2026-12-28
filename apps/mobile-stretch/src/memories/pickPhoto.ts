import { isDevice } from 'expo-device';
import {
  type ImagePickerOptions,
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
} from 'expo-image-picker';

export type PhotoSource = 'camera' | 'library';

export type Picked =
  | { status: 'cameraDenied' | 'cancelled' | PhotoSource }
  | { status: 'done'; uri: string };

const options: ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };

/** Asks for the camera only when someone chose it. A status that is a source means it didn't open. */
export const pickPhoto = async (source: PhotoSource): Promise<Picked> => {
  // A simulator has no camera, and asking for one closes the app.
  if (source === 'camera' && !isDevice) return { status: 'camera' };

  try {
    if (source === 'camera') {
      const { granted } = await requestCameraPermissionsAsync();

      if (!granted) return { status: 'cameraDenied' };
    }

    const { assets } =
      source === 'camera'
        ? await launchCameraAsync(options)
        : await launchImageLibraryAsync(options);
    const uri = assets?.at(0)?.uri;

    return uri === undefined
      ? { status: 'cancelled' }
      : { status: 'done', uri };
  } catch {
    return { status: source };
  }
};
