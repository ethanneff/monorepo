import { type Package } from '@shared/services';
import { useCallback } from 'react';
import { Option } from '@/ui/Option';
import { sayPlan } from './sayPlan';

/** One plan to pick. */
export const PlanOption = ({
  isPicked,
  onPick,
  plan,
}: {
  readonly isPicked: boolean;
  readonly onPick: (id: string) => void;
  readonly plan: Package;
}) => {
  const { detail, title } = sayPlan(plan);
  const pick = useCallback(() => {
    onPick(plan.id);
  }, [onPick, plan.id]);

  return (
    <Option
      detail={detail}
      isPicked={isPicked}
      onPress={pick}
      title={`${title}, ${plan.price}`}
    />
  );
};
