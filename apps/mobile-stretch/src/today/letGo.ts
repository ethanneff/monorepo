import { AccessibilityInfo } from 'react-native';
import { hasDraft } from '@/store/entries';
import { useStretch } from '@/store/store';
import { confirm } from '@/ui/confirm';

/** Lets go of a challenge that is still open, and asks before words are lost. */
export const letGo = async (id: string): Promise<boolean> => {
  const { actions, ...state } = useStretch.getState();

  if (hasDraft(state, id)) {
    const isSure = await confirm({
      action: 'Delete it',
      detail: 'It was never saved as a memory.',
      isDestructive: true,
      keep: 'Keep it',
      title: 'Delete what you added?',
    });

    if (!isSure) {
      return false;
    }
  }

  actions.discardDraft(id);
  // One that another phone swapped is gone with its draft.
  actions.putBack(id);
  AccessibilityInfo.announceForAccessibility('Let go');

  return true;
};
