import { View } from '@shared/components';
import { Words } from '@/ui/Words';
import { WeekRow } from './WeekRow';

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** This week, with the days' letters above it. */
export const WeekStrip = ({ today }: { readonly today: string }) => (
  <View>
    <View
      accessibilityElementsHidden
      flexDirection="row"
      importantForAccessibility="no-hide-descendants"
      justifyContent="space-between"
    >
      {LETTERS.map((letter, index) => (
        <View
          alignItems="center"
          // eslint-disable-next-line react/no-array-index-key -- two days share a letter
          key={index}
          width={`${100 / 7}%`}
        >
          <Words
            color="mutedForeground"
            fits
            title={letter}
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
