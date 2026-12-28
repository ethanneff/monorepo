import { AccessibilityInfo } from 'react-native';
import { now } from '@/clock';
import { getDay } from '@/rules/days';
import { EXTRAS_A_DAY } from '@/rules/limits';
import { selectExtras } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { confirm } from '@/ui/confirm';

/** Puts an extra back, and asks first when something was written about it. */
export const putBack = async (id: string): Promise<void> => {
  const { actions } = useStretch.getState();

  if (actions.putBack(id) === 'hasDraft') {
    const isSure = await confirm({
      action: 'Put it back',
      detail: 'What you wrote about it is deleted.',
      isDestructive: true,
      keep: 'Keep it',
      title: 'Put this challenge back?',
    });

    if (!isSure) {
      return;
    }

    actions.putBack(id, { discardDraft: true });
  }

  const taken = selectExtras(useStretch.getState(), getDay(now())).length;

  AccessibilityInfo.announceForAccessibility(
    `Put back. You can take ${EXTRAS_A_DAY - taken} more today.`,
  );
};
