import { Linking } from 'react-native';
import { Notice } from '@/ui/Notice';
import { useReminderPermission } from './useReminderPermission';

type Properties = { readonly trialEnd: string };

const openSettings = () => {
  void Linking.openSettings();
};

/** Whether the promised reminder will come, and how to get it if not. */
export const TrialReminder = ({ trialEnd }: Properties) => {
  const { permission, turnOn } = useReminderPermission();

  switch (permission) {
    case 'denied': {
      return (
        <Notice
          action={{ onPress: openSettings, title: 'Open settings' }}
          text={`Your phone is blocking notifications from Stretch, so we can’t remind you. Your trial ends ${trialEnd}.`}
        />
      );
    }
    case 'granted': {
      return (
        <Notice text="We’ll remind you two days before your trial ends. You can cancel in Settings whenever you like." />
      );
    }
    case 'unasked': {
      return (
        <Notice
          action={{ onPress: turnOn, title: 'Remind me' }}
          text="Want a reminder two days before your trial ends? Your phone will ask if Stretch may notify you."
        />
      );
    }
    default: {
      return null;
    }
  }
};
