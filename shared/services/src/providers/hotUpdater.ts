import { HotUpdater } from '@hot-updater/react-native';
import { type UpdatesProvider } from '../types';

type Options = { baseURL: string; key: string };

export const hotUpdater = ({ baseURL, key }: Options): UpdatesProvider => {
  // Hot Updater must start as the app loads so it can undo a broken update.
  const client = HotUpdater.init({
    baseURL,
    requestHeaders: { 'x-api-key': key },
  });

  return {
    apply: async () => {
      await client.reload();
    },
    check: async () => {
      const errors: Error[] = [];
      const update = await client.checkForUpdate({
        onError: (error) => {
          errors.push(error);
        },
        updateStrategy: 'fingerprint',
      });
      const error = errors.at(0);
      if (error) throw error;
      if (!update) return 'none';
      const isDownloaded = await update.updateBundle();
      if (!isDownloaded) throw new Error('The update could not be downloaded');
      return update.shouldForceUpdate ? 'required' : 'staged';
    },
  };
};
