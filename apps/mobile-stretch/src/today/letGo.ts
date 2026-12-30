import { AccessibilityInfo } from 'react-native';
import { now } from '@/clock';
import { getDay } from '@/rules/days';
import { hasDraft } from '@/store/entries';
import { useStretch } from '@/store/store';
import { type StretchState } from '@/store/types';
import { confirm } from '@/ui/confirm';
import { count } from './count';
import { findOpenYesterday } from './findOpenYesterday';
import { getRunAtStake } from './getRunAtStake';

type State = Pick<StretchState, 'drafts' | 'entries'>;

/** What to ask before words or days in a row are lost, if any are. */
const getQuestion = (
  state: State,
  id: string,
): Parameters<typeof confirm>[0] | undefined => {
  const today = getDay(now());
  const entries = Object.values(state.entries);
  const days =
    findOpenYesterday(entries, today)?.id === id
      ? getRunAtStake(entries, today)
      : 0;
  const run = `your ${count(days, 'day')} in a row will end`;

  if (hasDraft(state, id)) {
    return {
      action: 'Delete it',
      detail:
        days > 0
          ? `It was never saved as a memory, and ${run}.`
          : 'It was never saved as a memory.',
      isDestructive: true,
      keep: 'Keep it',
      title: 'Delete what you added?',
    };
  }

  return days > 0
    ? {
        action: 'Let it go',
        detail: `That’s all right, but ${run}. Every day you saved stays.`,
        isDestructive: true,
        keep: 'Keep it open',
        title: 'Let yesterday’s go?',
      }
    : undefined;
};

/** Lets go of a challenge that is still open, and asks first if something is lost. */
export const letGo = async (id: string): Promise<boolean> => {
  const { actions, ...state } = useStretch.getState();
  const question = getQuestion(state, id);

  if (question && !(await confirm(question))) {
    return false;
  }

  actions.discardDraft(id);
  // One that another phone swapped is gone with its draft.
  actions.putBack(id);
  AccessibilityInfo.announceForAccessibility('Let go');

  return true;
};
