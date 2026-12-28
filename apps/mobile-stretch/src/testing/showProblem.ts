// eslint-disable-next-line no-restricted-imports -- a link can fail on any screen
import { Alert } from 'react-native';

export const showProblem = (error: unknown): void => {
  Alert.alert('Test menu', error instanceof Error ? error.message : undefined);
};
