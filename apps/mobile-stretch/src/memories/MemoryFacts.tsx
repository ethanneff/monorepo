import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { type Entry } from '@/types';
import { Words } from '@/ui/Words';
import { MemoryRating } from './MemoryRating';

/** How long the day felt, and where its photo is. */
export const MemoryFacts = ({ entry }: { readonly entry: Entry }) => (
  <View gap={spacing.$16}>
    <MemoryRating entry={entry} />
    {entry.photoElsewhere && !entry.photo ? (
      <Words
        color="mutedForeground"
        title="This day has a photo on your other phone. Photos stay on the phone they were added on."
      />
    ) : null}
  </View>
);
