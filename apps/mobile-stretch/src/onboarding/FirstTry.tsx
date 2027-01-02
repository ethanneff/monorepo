import { View } from '@shared/components';
import { now } from '@shared/time';
import { useCallback, useRef } from 'react';
import { track } from '@/analytics';
import { getChallenge } from '@/challenges/library';
import { getVersion, needsEasier } from '@/challenges/version';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { Announcement } from '@/ui/Announcement';
import { categories } from '@/ui/categories';
import { ChallengeCard } from '@/ui/ChallengeCard';
import { Page } from '@/ui/Page';
import { SectionTitle } from '@/ui/SectionTitle';
import { useTextSize } from '@/ui/useTextSize';
import { getFirsts } from './firsts';

/** How long the card takes to open. A tap in that time was meant for the cover. */
const REVEAL_MS = 400;

type Properties = {
  /** Missing until the challenge is revealed. */
  readonly entry?: Entry;
  /** Whether it took the place of the question after it. */
  readonly isNew: boolean;
  readonly onDone: () => void;
};

export const FirstTry = ({ entry, isNew, onDone }: Properties) => {
  const { isShort } = useTextSize();
  const revealedAtRef = useRef(0);
  const choices = useStretch((state) => state.choices);
  const { hard, interests } = choices;
  const firsts = getFirsts(choices);
  const [next] = firsts;
  const challenge = getChallenge(entry?.challengeId ?? '') ?? next;
  const { category, id } = challenge;
  const { minutes, text } = getVersion(challenge, needsEasier(challenge, hard));
  const kind = categories[category].title.toLowerCase();

  const isRevealing = useCallback(
    () => now() - revealedAtRef.current < REVEAL_MS,
    [],
  );

  const handleReveal = useCallback(() => {
    revealedAtRef.current = now();
    useStretch.getState().actions.startFirst(id);
  }, [id]);

  const handleDone = useCallback(() => {
    if (!isRevealing()) {
      onDone();
    }
  }, [isRevealing, onDone]);

  const handleSwap = useCallback(() => {
    if (isRevealing()) {
      return;
    }

    const index = firsts.findIndex((first) => first.id === id);

    track('challenge_swapped', { category, challenge_id: id });

    const { actions } = useStretch.getState();

    // An answer about this one says nothing about the next.
    if (entry) actions.discardDraft(entry.id);
    actions.startFirst(firsts[(index + 1) % firsts.length].id);
  }, [category, entry, firsts, id, isRevealing]);

  const swap = (
    <ActionButton
      kind="quiet"
      onPress={handleSwap}
      title="Swap it for another"
    />
  );
  // On a short screen it shares a line with the main action and takes no room.
  const swapRoom = isShort ? undefined : (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      opacity={0}
      pointerEvents="none"
    >
      {swap}
    </View>
  );

  return (
    <Page
      footer={
        entry ? (
          <ActionButton
            onPress={handleDone}
            title="Done it"
          />
        ) : (
          <ActionButton
            onPress={handleReveal}
            title="Show me"
          />
        )
      }
      second={entry ? swap : swapRoom}
    >
      <SectionTitle
        isNew={isNew}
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
