import { AccessibilityInfo } from 'react-native';
import { now } from '@/clock';
import { getDay } from '@/rules/days';
import { EXTRAS_A_DAY } from '@/rules/limits';
import { selectExtras } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { confirm } from '@/ui/confirm';

/**
Puts an extra back, and asks first when something was written about it. False
when it is still there.
*/
export const putBack = async (id: string): Promise<boolean> => {
  const { actions } = useStretch.getState();
  let result = actions.putBack(id);

  if (result === 'hasDraft') {
    const isSure = await confirm({
      action: 'Put it back and delete it',
      detail: 'You started saving it. Putting it back deletes what you added.',
      isDestructive: true,
      keep: 'Keep this one',
      title: 'Put this challenge back?',
    });

    if (!isSure) {
      return false;
    }

    result = actions.putBack(id, { discardDraft: true });
  }

  if (result !== 'done') {
    return false;
  }

  const taken = selectExtras(useStretch.getState(), getDay(now())).length;

  AccessibilityInfo.announceForAccessibility(
    `Put back. You can take ${EXTRAS_A_DAY - taken} more today.`,
  );

  return true;
};
