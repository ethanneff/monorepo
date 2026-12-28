import { OfflineError } from '@shared/services';
import { services } from '@/services';

/** Reports what went wrong with the store, unless the phone was only offline. */
export const reportStore = (error: unknown): void => {
  if (!(error instanceof OfflineError)) {
    services.errors.capture(error);
  }
};
