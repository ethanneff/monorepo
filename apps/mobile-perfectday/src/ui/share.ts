import { Share } from 'react-native';
import { services } from '@/services';

const give = async (message: string): Promise<void> => {
  try {
    await Share.share({ message });
  } catch (error) {
    services.errors.capture(error);
  }
};

/** Opens the phone's own sheet, to save a text or to send it somewhere. */
export const shareText = (message: string): void => {
  void give(message);
};
