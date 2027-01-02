import { View } from '@shared/components';
import { type Clock } from '@/types';
import { formatClock } from '@/ui/format';
import { Words } from '@/ui/Words';
import { DayPartChoice, type Part } from './DayPartChoice';

const parts: Part[] = [
  { name: 'Morning', time: { hour: 8, minute: 0 } },
  { name: 'Midday', time: { hour: 12, minute: 0 } },
  { name: 'Evening', time: { hour: 20, minute: 0 } },
];

/** When in the day an own block comes up. */
export const DayPart = ({
  onPick,
  time,
}: {
  readonly onPick: (time: Clock) => void;
  readonly time: Clock;
}) => (
  <View gap={6}>
    <Words
      title={`Time of day, around ${formatClock(time)}`}
      variant="note"
    />
    <View
      flexDirection="row"
      flexWrap="wrap"
      gap={8}
    >
      {parts.map((part) => (
        <DayPartChoice
          isPicked={part.time.hour === time.hour}
          key={part.name}
          onPick={onPick}
          part={part}
        />
      ))}
    </View>
  </View>
);
