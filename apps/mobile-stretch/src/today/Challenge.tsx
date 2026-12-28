import { useCallback } from 'react';
import { getChallenge } from '@/challenges/library';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { findEntry } from '@/store/entries';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { formatDay } from '@/ui/formatDay';
import { Page } from '@/ui/Page';
import { Words } from '@/ui/Words';
import { ChallengePanel } from './ChallengePanel';
import { GoneChallenge } from './GoneChallenge';

/** One challenge by itself: an extra, or one from an earlier day. */
export const ChallengeScreen = ({ route }: ScreenProperties<'Challenge'>) => {
  const { entryId } = route.params;
  const navigation = useAppNavigation();
  const entry = useStretch((state) => findEntry(state, entryId));
  const challenge = entry && getChallenge(entry.challengeId);
  const isDone = entry?.status === 'done';

  const handlePress = useCallback(() => {
    navigation.navigate(isDone ? 'Memory' : 'Reflect', { entryId });
  }, [entryId, isDone, navigation]);

  if (!challenge || entry.status === 'swapped' || entry.deletedAt) {
    return <GoneChallenge />;
  }

  return (
    <Page
      footer={
        <ActionButton
          onPress={handlePress}
          title={isDone ? 'See this day' : 'Done it'}
        />
      }
    >
      <Words
        color="mutedForeground"
        title={formatDay(entry.day)}
      />
      <ChallengePanel challenge={challenge} />
    </Page>
  );
};
