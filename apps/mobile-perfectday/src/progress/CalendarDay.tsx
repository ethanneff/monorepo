import { Touchable } from '@shared/components';
import { useCallback } from 'react';
import { type DayKind } from '@/rules/weeks';
import { formatDay } from '@/ui/format';
import { DayDot } from './DayDot';
import { kindTexts } from './kinds';

type Properties = {
  readonly day: string;
  readonly isOpen: boolean;
  readonly kind: DayKind;
  readonly onOpen: (day: string) => void;
};

/** One day in the calendar. It opens unless it is still to come. */
export const CalendarDay = ({ day, isOpen, kind, onOpen }: Properties) => {
  const open = useCallback(() => {
    onOpen(day);
  }, [day, onOpen]);

  return (
    <Touchable
      accessibilityLabel={`${formatDay(day)}, ${kindTexts[kind]}`}
      accessibilityRole="button"
      accessibilityState={{ disabled: !isOpen }}
      disabled={!isOpen}
      onPress={open}
      style={{
        alignItems: 'center',
        height: 48,
        justifyContent: 'center',
        width: `${100 / 7}%`,
      }}
    >
      <DayDot
        kind={kind}
        number={Number(day.slice(-2))}
      />
    </Touchable>
  );
};
