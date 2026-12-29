import { AccessibilityInfo } from 'react-native';
import { useStretch } from '@/store/store';
import { confirm } from '@/ui/confirm';

/** Lets go of a challenge for the next errand, and asks before words are lost. */
export const letGo = async (id: string): Promise<boolean> => {
  const { actions } = useStretch.getState();
  let result = actions.putBack(id);

  if (result === 'hasDraft') {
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

    result = actions.putBack(id, { discardDraft: true });
  }

  if (result !== 'done') {
    return false;
  }

  AccessibilityInfo.announceForAccessibility('Let go');

  return true;
};
