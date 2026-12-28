import { useTheme, View } from '@shared/components';
import { getChallenge } from '@/challenges/library';
import { BarRow } from '@/insights/BarRow';
import { lengthWords } from '@/insights/words';
import { type Entry } from '@/types';
import { categories } from '@/ui/categories';
import { Words } from '@/ui/Words';

/** Its category, how long the day felt, and where its photo is. */
export const MemoryFacts = ({ entry }: { readonly entry: Entry }) => {
  const { spacing } = useTheme();
  const { challengeId, longer, photo, photoElsewhere } = entry;
  const challenge = getChallenge(challengeId);
  const look = challenge ? categories[challenge.category] : undefined;

  return (
    <View gap={spacing.$16}>
      {longer === undefined ? null : (
        <BarRow
          color={look?.color}
          icon={look?.icon}
          label={look?.title ?? 'This day'}
          length={longer}
          value={lengthWords[longer]}
        />
      )}
      {photoElsewhere && !photo ? (
        <Words
          color="mutedForeground"
          title="This day has a photo on your other phone. Photos stay on the phone they were added on."
        />
      ) : null}
    </View>
  );
};
