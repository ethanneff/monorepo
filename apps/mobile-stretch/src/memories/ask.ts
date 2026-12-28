// The shared package has no wrapper for this one.
// eslint-disable-next-line no-restricted-imports
import { Alert } from 'react-native';

type Question = {
  /** What happens, such as "Delete". */
  action: string;
  detail: string;
  /** What keeps everything as it is. */
  keep: string;
  onConfirm: () => void;
  title: string;
};

/** Asks before something is lost. */
export const ask = ({
  action,
  detail,
  keep,
  onConfirm,
  title,
}: Question): void => {
  Alert.alert(title, detail, [
    { style: 'cancel', text: keep },
    { onPress: onConfirm, style: 'destructive', text: action },
  ]);
};
