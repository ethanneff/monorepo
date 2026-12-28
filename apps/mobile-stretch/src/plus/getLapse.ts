import { type Subscription } from '@shared/services';
import { getDay } from '@/rules/days';

export type Lapse = {
  /** Left out after a refund, when the paid time would have gone on. */
  endedOn?: string;
  wasTrial: boolean;
};

/** How Stretch+ ended for someone who had it, or nothing. */
export const getLapse = (
  subscription: Subscription,
  now: number,
): Lapse | undefined => {
  const { endsAt, isActive } = subscription;

  return isActive || endsAt === undefined
    ? undefined
    : {
        ...(endsAt <= now && { endedOn: getDay(endsAt) }),
        wasTrial: 'wasTrial' in subscription && subscription.wasTrial === true,
      };
};
