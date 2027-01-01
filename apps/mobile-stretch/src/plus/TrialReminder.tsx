import { useCallback, useState } from 'react';
import { Linking } from 'react-native';
import { usePermission } from '@/permission';
import { usePlanFailed, useTrialPlanned } from '@/reminders';
import { describeFailure } from '@/reminders/describeFailure';
import { Notice } from '@/ui/Notice';
import { getCancelPlace, getCancelTime } from './storeName';

type Properties = { readonly trialEnd: string };

const openSettings = () => {
  void Linking.openSettings();
};

/** Whether the promised reminder will come, and how to get it if not. */
export const TrialReminder = ({ trialEnd }: Properties) => {
  const { permission, tries, turnOn } = usePermission();
  const hasFailed = usePlanFailed();
  const isPlanned = useTrialPlanned();
  // Until a tap, it is part of the page and not an answer.
  const [hasTapped, setHasTapped] = useState(false);

  const handleTurnOn = useCallback(async () => {
    await turnOn();
    setHasTapped(true);
  }, [turnOn]);

  if (permission === undefined) {
    return null;
  }

  if (permission === 'denied') {
    return (
      <Notice
        action={{ onPress: openSettings, title: 'Open settings' }}
        isNew={hasTapped}
        text={`Your phone is blocking notifications from Oddquest, so we can’t remind you. Your trial ends ${trialEnd}.`}
      />
    );
  }

  if (hasFailed) {
    const reason =
      tries === 0
        ? 'Your phone didn’t take the reminder, so we may not be able to remind you.'
        : `${describeFailure(tries)} We may not be able to remind you.`;

    return (
      <Notice
        action={{ onPress: handleTurnOn, title: 'Try again' }}
        isNew={tries > 0}
        text={`${reason} Your trial ends ${trialEnd}.`}
      />
    );
  }

  if (permission === 'unasked') {
    return (
      <Notice
        action={{ onPress: handleTurnOn, title: 'Remind me' }}
        text="Want a reminder two days before your trial ends? Your phone will ask if Oddquest may notify you."
      />
    );
  }

  const start = isPlanned
    ? 'We’ll remind you two days before your trial ends.'
    : `Your trial ends ${trialEnd}.`;

  return (
    <Notice
      isNew={hasTapped}
      text={`${start} If you don’t want to pay, cancel in ${getCancelPlace()} ${getCancelTime()}.`}
    />
  );
};
