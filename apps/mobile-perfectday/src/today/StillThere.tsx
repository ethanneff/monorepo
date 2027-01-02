import { View } from '@shared/components';
import { addDays } from '@shared/time';
import { getDoneDays } from '@/rules/blocks';
import { countPoints, getLevel } from '@/rules/level';
import { countSkipsLeft } from '@/rules/misses';
import { useDay } from '@/store/store';
import { Fact } from '@/ui/Fact';
import { count } from '@/ui/format';

/** What someone who was away still has. */
export const StillThere = ({ today }: { readonly today: string }) => {
  const state = useDay();
  const lately = new Set(
    getDoneDays(state).filter((day) => day > addDays(today, -14)),
  ).size;
  const skips = countSkipsLeft(state, today);

  return (
    <View
      gap={10}
      marginTop="auto"
      paddingTop={8}
    >
      <Fact
        label="Your level"
        value={`Still ${getLevel(countPoints(state)).level}`}
      />
      <Fact
        label="Last 14 days"
        value={count(lately, 'good day')}
      />
      {skips === 0 ? null : (
        <Fact
          label="Spare days left this week"
          value={`${skips} of 2`}
        />
      )}
    </View>
  );
};
