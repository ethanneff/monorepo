import { track } from '@/analytics';
import { getChallenge } from '@/challenges/library';
import { syncNow } from '@/data/sync';
import { refreshReminders } from '@/reminders';
import { services } from '@/services';
import { findDraft, findEntry } from '@/store/entries';
import { useStretch } from '@/store/store';
import { type Actions } from '@/store/types';

type Answer = Parameters<Actions['finish']>[1];
type Result = ReturnType<Actions['finish']>;

const run = async (task: () => Promise<void>): Promise<void> => {
  try {
    await task();
  } catch (error) {
    services.errors.capture(error);
  }
};

/**
Finishes a challenge and counts it. What is not given comes from its draft. `again` comes after a second quick tap. After
`joined` another phone finished it first, and counted it.
*/
export const finishEntry = (id: string, answer: Answer = {}): Result => {
  const { actions, ...state } = useStretch.getState();
  const entry = findEntry(state, id);
  const { longer = findDraft(state, id)?.longer } = answer;
  const result = actions.finish(id, answer);

  if (!entry || result !== 'done') {
    return result;
  }

  const challenge = getChallenge(entry.challengeId);

  if (challenge) {
    const counted = {
      category: challenge.category,
      challenge_id: challenge.id,
    };

    track('challenge_finished', { ...counted, source: entry.source });

    if (longer !== undefined) {
      track('reflection_answered', counted);
    }
  }

  for (const task of [refreshReminders, syncNow]) {
    void run(task);
  }

  return result;
};
