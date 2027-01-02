import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { getIsPlus } from '@/plus/access';
import { turnOnReminders } from '@/reminders/reminders';
import { canStartBlock } from '@/rules/access';
import { type Draft, EMPTY_DRAFT } from '@/store/state';
import { useDay } from '@/store/store';
import { WHY_LENGTH } from '@/store/text';
import { type Clock } from '@/types';
import { BigButton } from '@/ui/BigButton';
import { Page } from '@/ui/Page';
import { TimeField } from '@/ui/TimeField';
import { Words } from '@/ui/Words';
import { DayPart } from './DayPart';
import { DaysField } from './DaysField';
import { DraftField } from './DraftField';

const NOON: Clock = { hour: 12, minute: 0 };

/** Makes a block of the person's own, with one or two steps. */
export const MakeBlockScreen = () => {
  const navigation = useAppNavigation();
  const {
    first,
    name,
    remindAt,
    second,
    startsWhen,
    usualTime = NOON,
    weekdays,
    why,
  } = useDay(({ draft = EMPTY_DRAFT }) => draft);
  const keep = useCallback((change: Partial<Draft>) => {
    const { actions, draft = EMPTY_DRAFT } = useDay.getState();

    actions.keepDraft({ ...draft, ...change });
  }, []);
  const pickDays = useCallback(
    (days: number[] | undefined) => {
      keep({ weekdays: days });
    },
    [keep],
  );
  const pickTime = useCallback(
    (time: Clock) => {
      keep({ usualTime: time });
    },
    [keep],
  );
  const pickReminder = useCallback(
    (time: Clock | undefined) => {
      keep({ remindAt: time });
    },
    [keep],
  );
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
      weekdays,
      why,
    });
    useDay.getState().actions.keepDraft(undefined);

    if (remindAt) {
      void turnOnReminders();
    }

    navigation.popToTop();
  }, [
    first,
    name,
    navigation,
    remindAt,
    second,
    startsWhen,
    usualTime,
    weekdays,
    why,
  ]);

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
      <DraftField
        field="name"
        hint="Guitar"
        label="Name"
      />
      <DraftField
        field="startsWhen"
        hint="When the coffee is ready"
        label="It starts when"
      />
      <DraftField
        field="first"
        hint="Something small enough for a bad day"
        label="First step"
      />
      <DraftField
        field="second"
        label="Second step, if you want one"
      />
      <DraftField
        field="why"
        hint="What it is good for"
        label="Your why"
        length={WHY_LENGTH}
      />
      <DaysField
        onChange={pickDays}
        value={weekdays}
      />
      <DayPart
        onPick={pickTime}
        time={usualTime}
      />
      <TimeField
        onChange={pickReminder}
        start={usualTime}
        time={remindAt}
      />
    </Page>
  );
};
