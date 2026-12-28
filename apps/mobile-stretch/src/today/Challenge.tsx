import { useCallback } from 'react';
import { getChallenge } from '@/challenges/library';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { findEntry, getEntryText } from '@/store/entries';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { ChangeAnnouncement } from '@/ui/ChangeAnnouncement';
import { confirm } from '@/ui/confirm';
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
  const prefersEasier = useStretch((state) => state.prefersEasier);
  const challenge = entry && getChallenge(entry.challengeId);
  const isDone = entry?.status === 'done';

  const handlePress = useCallback(() => {
    if (!isDone) {
      // Having begun keeps it open here if another phone swaps it now.
      useStretch.getState().actions.saveDraft(entryId, {});
    }

    navigation.navigate(isDone ? 'Memory' : 'Reflect', { entryId });
  }, [entryId, isDone, navigation]);

  const handlePutBack = useCallback(async () => {
    const putBack = (discardDraft: boolean) =>
      useStretch.getState().actions.putBack(entryId, { discardDraft });
    let result = putBack(false);

    if (result === 'hasDraft') {
      const isSure = await confirm({
        action: 'Put it back and delete it',
        detail:
          'You started saving it. Putting it back deletes what you added.',
        isDestructive: true,
        keep: 'Keep this one',
        title: 'Put this challenge back?',
      });

      if (!isSure) {
        return;
      }

      result = putBack(true);
    }

    if (result === 'done') {
      navigation.goBack();
    }
  }, [entryId, navigation]);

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
      second={
        !isDone && entry.source === 'extra' ? (
          <ActionButton
            kind="quiet"
            onPress={handlePutBack}
            title="Put it back"
          />
        ) : undefined
      }
    >
      <Words
        color="mutedForeground"
        title={formatDay(entry.day)}
      />
      <ChallengePanel entry={entry} />
      <ChangeAnnouncement text={getEntryText(entry, prefersEasier)} />
    </Page>
  );
};
