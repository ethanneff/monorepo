import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useMemo } from 'react';
import { getVersion, needsEasier } from '@/challenges/version';
import { useStretch } from '@/store/store';
import { Words } from '@/ui/Words';
import { describeMinutes } from '@/words';
import { getErrandOffer } from './getErrand';
import { NoteCard } from './NoteCard';

/** On some days, a challenge to keep for when someone is out anyway. */
export const ErrandOffer = ({ day }: { readonly day: string }) => {
  const choices = useStretch((state) => state.choices);
  const entries = useStretch((state) => state.entries);
  const seed = useStretch((state) => state.seed);
  const challenge = useMemo(
    () => getErrandOffer({ choices, entries, seed }, day),
    [choices, day, entries, seed],
  );
  const id = challenge?.id;

  const handleKeep = useCallback(() => {
    if (id !== undefined) {
      useStretch.getState().actions.takeErrand(id);
    }
  }, [id]);

  if (!challenge) {
    return null;
  }

  const version = getVersion(challenge, needsEasier(challenge, choices.hard));

  return (
    <NoteCard
      actions={[{ onPress: handleKeep, title: 'Keep it for a week' }]}
      text={version.text}
      title="For your next errand"
    >
      <View paddingTop={spacing.$8}>
        <Words
          size="detail"
          title={`${describeMinutes(version)}, besides today’s own`}
        />
      </View>
    </NoteCard>
  );
};
