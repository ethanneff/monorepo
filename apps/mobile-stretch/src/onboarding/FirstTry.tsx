import { useCallback } from 'react';
import { track } from '@/analytics';
import { getChallenge } from '@/challenges/library';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { Announcement } from '@/ui/Announcement';
import { categories } from '@/ui/categories';
import { ChallengeCard } from '@/ui/ChallengeCard';
import { FooterActions } from '@/ui/FooterActions';
import { Page } from '@/ui/Page';
import { SectionTitle } from '@/ui/SectionTitle';
import { getFirsts } from './firsts';

type Properties = {
  /** Missing until the challenge is revealed. */
  readonly entry?: Entry;
  readonly onDone: () => void;
};

export const FirstTry = ({ entry, onDone }: Properties) => {
  const interests = useStretch(({ choices }) => choices.interests);
  const firsts = getFirsts(interests);
  const [next] = firsts;
  const challenge = getChallenge(entry?.challengeId ?? '') ?? next;
  const { category, id, minutes, text } = challenge;
  const kind = categories[category].title.toLowerCase();

  const handleReveal = useCallback(() => {
    useStretch.getState().actions.startFirst(id);
  }, [id]);

  const handleSwap = useCallback(() => {
    const index = firsts.findIndex((first) => first.id === id);

    track('challenge_swapped', { category, challenge_id: id });
    useStretch
      .getState()
      .actions.startFirst(firsts[(index + 1) % firsts.length].id);
  }, [category, firsts, id]);

  return (
    <Page
      footer={
        entry ? (
          <FooterActions
            main={
              <ActionButton
                onPress={onDone}
                title="Done it"
              />
            }
            second={
              <ActionButton
                kind="quiet"
                onPress={handleSwap}
                title="Swap it for another"
              />
            }
          />
        ) : (
          <ActionButton
            onPress={handleReveal}
            title="Show me"
          />
        )
      }
    >
      <SectionTitle
        title={
          interests.includes(category)
            ? `You picked ${kind}, so try this`
            : 'Here’s one to try right now'
        }
      />
      {entry ? <Announcement text={text} /> : null}
      <ChallengeCard
        category={category}
        closedTitle="Your first challenge is ready"
        fills
        isOpen={entry !== undefined}
        minutes={minutes}
        text={text}
      />
    </Page>
  );
};
