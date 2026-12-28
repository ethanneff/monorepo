import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useState } from 'react';
import { track } from '@/analytics';
import { getChallenge } from '@/challenges/library';
import { useStretch } from '@/store/store';
import { type Entry, type Rating } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { RatingScale } from '@/ui/RatingScale';
import { Words } from '@/ui/Words';
import { FocusedTitle } from './FocusedTitle';

const TITLE = 'Did that minute feel longer?';

type Properties = { readonly entry: Entry };

export const FirstFeeling = ({ entry: { challengeId, id } }: Properties) => {
  const [longer, setLonger] = useState<Rating>();
  const [hasFailed, setHasFailed] = useState(false);

  const handleSave = useCallback(() => {
    const { actions, entries } = useStretch.getState();

    // A second quick tap comes before the screen changes.
    if (entries[id].status === 'done') {
      return;
    }

    const result = actions.finish(id, { longer });
    const category = getChallenge(challengeId)?.category;

    setHasFailed(result !== 'done');

    if (result !== 'done' || !category) {
      return;
    }

    const challenge = { category, challenge_id: challengeId };

    track('challenge_finished', { ...challenge, source: 'first' });
    track('reflection_answered', challenge);
  }, [challengeId, id, longer]);

  return (
    <Page
      footer={
        <ActionButton
          disabled={longer === undefined}
          onPress={handleSave}
          title="Save this minute"
        />
      }
    >
      <View gap={spacing.$8}>
        <FocusedTitle title={TITLE} />
        <Words
          color="mutedForeground"
          title="Compared with a minute of scrolling."
        />
      </View>
      <RatingScale
        accessibilityLabel={TITLE}
        high="Much longer"
        low="It flew by"
        onChange={setLonger}
        value={longer}
      />
      {hasFailed ? (
        <Notice
          text="Your phone couldn’t save that. Free up some space, then try again."
          tone="error"
        />
      ) : null}
    </Page>
  );
};
