import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import { services } from '@/services';
import { tell } from './confirm';

const give = async (name: string, text: string): Promise<void> => {
  try {
    // As a file, because Android refuses to pass on a long text.
    const file = new File(Paths.cache, name);

    file.create({ overwrite: true });
    await file.write(text);
    await shareAsync(file.uri, { mimeType: 'text/plain' });
  } catch (error) {
    services.errors.capture(error);
    tell('That didn’t work', 'Your phone could not make the file. Try again.');
  }
};

/** Opens the phone's own sheet, to save a text or to send it somewhere. */
export const shareText = (name: string, text: string): void => {
  void give(name, text);
};
