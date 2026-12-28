import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Words } from '@/ui/Words';
import { weekdays } from './weekdays';

type Properties = {
  /** The place of today, from 0 on Monday. */
  readonly today: number;
};

export const DayLetters = ({ today }: Properties) => (
  <View
    flexDirection="row"
    gap={spacing.$4}
  >
    {weekdays.map((name, index) => (
      <Words
        color={index === today ? 'primary' : 'mutedForeground'}
        key={name}
        size={index === today ? 'strong' : 'detail'}
        style={{ flex: 1 }}
        textAlign="center"
        title={name.charAt(0)}
      />
    ))}
  </View>
);
