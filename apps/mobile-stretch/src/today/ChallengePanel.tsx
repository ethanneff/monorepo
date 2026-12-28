import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useState } from 'react';
import { type Challenge } from '@/challenges/types';
import { Announcement } from '@/ui/Announcement';
import { ChallengeCard } from '@/ui/ChallengeCard';
import { TextAction } from '@/ui/TextAction';
import { Words } from '@/ui/Words';

type Properties = {
  /** Nothing while it is being chosen, which looks like a closed card. */
  readonly challenge?: Challenge;
  readonly isOpen?: boolean;
};

/** A challenge, why it is worth doing, and its easier version. */
export const ChallengePanel = ({ challenge, isOpen = true }: Properties) => {
  const [easierId, setEasierId] = useState<string>();
  const {
    category = 'mindful',
    easier,
    id,
    minutes = 1,
    why,
  } = challenge ?? {};
  const isEasier = easier !== undefined && easierId === id;
  const text = (isEasier ? easier : challenge?.text) ?? '';

  const handleSwitch = useCallback(() => {
    setEasierId(isEasier ? undefined : id);
  }, [id, isEasier]);

  return (
    <View
      flexGrow={1}
      gap={spacing.$8}
    >
      <ChallengeCard
        category={category}
        fills
        isOpen={isOpen}
        minutes={minutes}
        text={text}
      />
      {isEasier ? <Announcement text={easier} /> : null}
      {why && isOpen ? (
        <Words
          color="mutedForeground"
          title={why}
        />
      ) : null}
      {easier && isOpen ? (
        <TextAction
          onPress={handleSwitch}
          title={isEasier ? 'Show the first version' : 'Show an easier version'}
        />
      ) : null}
    </View>
  );
};
