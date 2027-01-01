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

/** What to ask, as nothing brings it back. */
const getQuestion = (
  state: State,
  id: string,
): Parameters<typeof confirm>[0] => {
  const today = getDay(now());
  const entries = Object.values(state.entries);
  const isYesterday = findOpenYesterday(entries, today)?.id === id;
  const days = isYesterday ? getRunAtStake(entries, today) : 0;
  const run = `your ${count(days, 'day')} in a row will end`;

  if (hasDraft(state, id)) {
    return {
      action: 'Delete it',
      detail:
        days > 0
          ? `You can’t save it afterwards, and ${run}.`
          : 'You can’t save it afterwards.',
      isDestructive: true,
      keep: 'Keep it',
      title: 'Delete what you added?',
    };
  }

  return {
    action: 'Let it go',
    detail:
      days > 0
        ? `That’s all right, but you can’t save it afterwards, and ${run}.`
        : 'That’s all right, but you can’t save it afterwards.',
    isDestructive: true,
    keep: 'Keep it open',
    title: isYesterday ? 'Let yesterday’s go?' : 'Let this one go?',
  };
};

/** Lets go of a challenge that is still open, and always asks first. */
export const letGo = async (id: string): Promise<boolean> => {
  const { actions, ...state } = useStretch.getState();

  if (!(await confirm(getQuestion(state, id)))) {
    return false;
  }

  actions.discardDraft(id);
  // One that another phone swapped is gone with its draft.
  actions.putBack(id);
  AccessibilityInfo.announceForAccessibility('Let go');

  return true;
};
