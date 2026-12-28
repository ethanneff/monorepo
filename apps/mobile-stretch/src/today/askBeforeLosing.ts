// The shared package has no wrapper for this one.
// eslint-disable-next-line no-restricted-imports
import { Alert } from 'react-native';

type Question = {
  readonly keep: string;
  readonly lose: string;
  readonly onLose: () => void;
  readonly text: string;
  readonly title: string;
};

/** The phone's own question, for the only thing here that can't be undone. */
export const askBeforeLosing = ({
  keep,
  lose,
  onLose,
  text,
  title,
}: Question): void => {
  Alert.alert(title, text, [
    { style: 'cancel', text: keep },
    { onPress: onLose, style: 'destructive', text: lose },
  ]);
};
