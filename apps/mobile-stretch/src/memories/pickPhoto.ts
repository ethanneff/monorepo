import { isDevice } from 'expo-device';
import {
  UIImagePickerPreferredAssetRepresentationMode as Format,
  getPendingResultAsync,
  type ImagePickerOptions,
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
} from 'expo-image-picker';
import { Platform } from 'react-native';
import { attempt } from '@/store/attempt';
import { findEntry } from '@/store/entries';
import { clearCopies } from '@/store/photos';
import { useStretch } from '@/store/store';

export type PhotoSource = 'camera' | 'library';

export type Picked =
  | { status: 'cameraDenied' | 'cancelled' | PhotoSource }
  | { status: 'done'; uri: string };

const options: ImagePickerOptions = {
  mediaTypes: ['images'],
  // An iPhone's own format, HEIC, opens in few browsers. This gives a JPEG, so
  // an export can be read anywhere.
  preferredAssetRepresentationMode: Format.Compatible,
  quality: 0.8,
};

const setPicking = (picking: string | undefined): void => {
  useStretch.setState({ picking });
};

const open = async (source: PhotoSource): Promise<Picked> => {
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

/**
Asks for the camera only when someone chose it. A status that is a source means it
didn't open. The photo is for the day with this ID, which gets it from
`recoverPhoto` when Android closes the app meanwhile.
*/
export const pickPhoto = async (
  source: PhotoSource,
  entryId?: string,
): Promise<Picked> => {
  // A simulator has no camera, and asking for one closes the app.
  if (source === 'camera' && !isDevice) return { status: 'camera' };

  setPicking(entryId);

  const picked = await open(source);

  setPicking(undefined);

  return picked;
};

/** Gives the day its photo. A finished one is a memory, and an open one waits. */
const attach = (id: string, uri: string): void => {
  const { actions, ...state } = useStretch.getState();

  if (findEntry(state, id)?.status === 'done') {
    actions.setPhoto(id, uri);
  } else {
    actions.saveDraft(id, { photo: uri });
  }
};

/**
Android can close the app while the camera or the photos are open, mostly on phones
with little memory. It then hands over the photo at the next start. Call it once
when the app starts. Never rejects.
*/
export const recoverPhoto = async (): Promise<void> => {
  const { picking } = useStretch.getState();

  if (picking === undefined) {
    return;
  }

  try {
    const result =
      Platform.OS === 'android' ? await getPendingResultAsync() : null;
    const uri =
      result && 'assets' in result ? result.assets?.at(0)?.uri : undefined;

    if (uri !== undefined) {
      attach(picking, uri);
    }
  } catch {
    // The error can name the photo. Without it, there is nothing to add.
  }

  setPicking(undefined);
  // The start left the picker's copies alone, because of this one.
  attempt(() => {
    clearCopies();
  });
};
