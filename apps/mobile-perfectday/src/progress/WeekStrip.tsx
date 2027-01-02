import { View } from '@shared/components';
import { Words } from '@/ui/Words';
import { WeekRow } from './WeekRow';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** This week, with the names of its days above it. */
export const WeekStrip = ({ today }: { readonly today: string }) => (
  <View>
    <View
      accessibilityElementsHidden
      flexDirection="row"
      importantForAccessibility="no-hide-descendants"
      justifyContent="space-between"
      marginHorizontal={-12}
    >
      {DAYS.map((name) => (
        <View
          alignItems="center"
          key={name}
          width={`${100 / 7}%`}
        >
          <Words
            color="mutedForeground"
            fits
            title={name}
            variant="note"
          />
        </View>
      ))}
    </View>
    <WeekRow
      from={today}
      today={today}
    />
  </View>
);
