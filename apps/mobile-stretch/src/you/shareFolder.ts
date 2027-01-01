import { Directory } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import { Platform } from 'react-native';

/** Android starts at the top of the phone, which it doesn't let an app use. */
const DOCUMENTS =
  'content://com.android.externalstorage.documents/document/primary%3ADocuments';

const copyInto = (source: Directory, target: Directory): void => {
  for (const item of source.list()) {
    if (item instanceof Directory) {
      copyInto(item, target.createDirectory(item.name));
    } else {
      target.createFile(item.name, item.type).writeSync(item.bytesSync());
    }
  }
};

const pickPlace = async (): Promise<Directory | undefined> => {
  try {
    return await Directory.pickDirectoryAsync(DOCUMENTS);
  } catch {
    return undefined;
  }
};

/**
Hands a folder to the person. An iPhone's share sheet takes one whole, and doesn't
tell what they did with it: `unknown`. Android's can't, so there they pick where
to save it. `cancelled` when they pick nothing.
*/
export const shareFolder = async (
  uri: string,
): Promise<'cancelled' | 'done' | 'unknown'> => {
  if (Platform.OS !== 'android') {
    await shareAsync(uri);

    return 'unknown';
  }

  const folder = new Directory(uri);
  const place = await pickPlace();

  if (!place) {
    return 'cancelled';
  }

  copyInto(folder, place.createDirectory(folder.name));

  return 'done';
};
