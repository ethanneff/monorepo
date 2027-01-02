import { useCallback, useState } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { getIsPlus } from '@/plus/access';
import { turnOnReminders } from '@/reminders/reminders';
import { canStartBlock } from '@/rules/access';
import { useDay } from '@/store/store';
import { WHY_LENGTH } from '@/store/text';
import { type Clock } from '@/types';
import { BigButton } from '@/ui/BigButton';
import { Field } from '@/ui/Field';
import { Page } from '@/ui/Page';
import { TimeField } from '@/ui/TimeField';
import { Words } from '@/ui/Words';
import { DayPart } from './DayPart';

const NOON: Clock = { hour: 12, minute: 0 };

/** Makes a block of the person's own, with one or two steps. */
export const MakeBlockScreen = () => {
  const navigation = useAppNavigation();
  const [name, setName] = useState('');
  const [startsWhen, setStartsWhen] = useState('');
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [why, setWhy] = useState('');
  const [remindAt, setRemindAt] = useState<Clock>();
  const [usualTime, setUsualTime] = useState(NOON);
  const isReady = name.trim() !== '' && (first + second).trim() !== '';

  const save = useCallback(() => {
    // What was typed is still here when Plus closes.
    if (!canStartBlock(useDay.getState(), getIsPlus())) {
      navigation.navigate('Plus');

      return;
    }

    useDay.getState().actions.addOwnBlock({
      name,
      remindAt,
      startsWhen,
      steps: [first, second],
      usualTime,
      why,
    });

    if (remindAt) {
      void turnOnReminders();
    }

    navigation.popToTop();
  }, [first, name, navigation, remindAt, second, startsWhen, usualTime, why]);

  return (
    <Page
      footer={
        <BigButton
          disabled={!isReady}
          label="Start this block"
          onPress={save}
        />
      }
      header={
        <Words
          title="Your own block"
          variant="hero"
        />
      }
    >
      <Field
        hint="Guitar"
        label="Name"
        onChange={setName}
      />
      <Field
        hint="When the coffee is ready"
        label="It starts when"
        onChange={setStartsWhen}
      />
      <Field
        hint="Something small enough for a bad day"
        label="First step"
        onChange={setFirst}
      />
      <Field
        label="Second step, if you want one"
        onChange={setSecond}
      />
      <Field
        hint="What it is good for"
        label="Your why"
        length={WHY_LENGTH}
        onChange={setWhy}
      />
      <DayPart
        onPick={setUsualTime}
        time={usualTime}
      />
      <TimeField
        onChange={setRemindAt}
        start={usualTime}
        time={remindAt}
      />
    </Page>
  );
};
