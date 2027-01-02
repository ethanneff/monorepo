// eslint-disable-next-line no-restricted-imports -- the phone's own box
import { Alert } from 'react-native';

type Question = {
  no: string;
  text: string;
  title: string;
  /** What the other button says, and whether it deletes something. */
  yes: { isDangerous?: boolean; label: string; onPress: () => void };
};

/** Asks before something that can't be undone. */
export const confirm = ({ no, text, title, yes }: Question): void => {
  Alert.alert(title, text, [
    { style: 'cancel', text: no },
    {
      onPress: yes.onPress,
      style: yes.isDangerous ? 'destructive' : 'default',
      text: yes.label,
    },
  ]);
};

export const tell = (title: string, text: string): void => {
  Alert.alert(title, text);
};
