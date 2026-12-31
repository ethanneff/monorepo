import { useCallback } from 'react';
import { track } from '@/analytics';
import { getChallenge } from '@/challenges/library';
import { findDraft } from '@/store/entries';
import { useStretch } from '@/store/store';
import { type Entry, type Rating } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { RatingScale } from '@/ui/RatingScale';
import { usePageProblem } from '@/ui/usePageProblem';

const TITLE = 'Did that minute feel longer?';

type Properties = { readonly entry: Entry };

export const FirstFeeling = ({ entry: { challengeId, id } }: Properties) => {
  const longer = useStretch((state) => findDraft(state, id)?.longer);
  const { clearProblem, problem, showProblem } = usePageProblem();

  const handleChange = useCallback(
    (rating: Rating) => {
      useStretch.getState().actions.saveDraft(id, { longer: rating });
    },
    [id],
  );

  const handleSave = useCallback(() => {
    const { actions, entries } = useStretch.getState();

    // A second quick tap comes before the screen changes.
    if (entries[id].status === 'done') {
      return;
    }

    const result = actions.finish(id, {});

    if (result !== 'done') {
      showProblem(
        'Your phone couldn’t save that. Free up some space, then try again.',
      );

      return;
    }

    clearProblem();

    const category = getChallenge(challengeId)?.category;

    if (!category) {
      return;
    }

    const challenge = { category, challenge_id: challengeId };

    track('challenge_finished', { ...challenge, source: 'first' });
    track('reflection_answered', challenge);
  }, [challengeId, clearProblem, id, showProblem]);

  return (
    <Page
      footer={
        <ActionButton
          disabled={longer === undefined}
          onPress={handleSave}
          title="Save this minute"
        />
      }
      isNew
      isQuestion
      lead="Compared with a minute of scrolling."
      title={TITLE}
    >
      <RatingScale
        accessibilityLabel={TITLE}
        high="Much longer"
        low="It flew by"
        onChange={handleChange}
        value={longer}
      />
      {problem ? (
        <Notice
          text={problem}
          tone="error"
        />
      ) : null}
    </Page>
  );
};
