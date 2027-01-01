import Purchases from 'react-native-purchases';
import { OfflineError } from '../OfflineError';

const isOffline = (error: unknown) => {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return false;
  }
  const { NETWORK_ERROR, OFFLINE_CONNECTION_ERROR } =
    Purchases.PURCHASES_ERROR_CODE;
  return [NETWORK_ERROR, OFFLINE_CONNECTION_ERROR].some(
    (code) => code === error.code,
  );
};

/** Tells a missing connection apart from everything else that can fail. */
export const reach = async <T>(request: Promise<T>): Promise<T> => {
  try {
    return await request;
  } catch (error) {
    throw isOffline(error) ? new OfflineError(error) : error;
  }
};
