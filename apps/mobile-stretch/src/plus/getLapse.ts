import { getDay } from '@/rules/days';
import { type StretchState } from '@/store/types';

export type Lapse = {
  /** Left out after a refund, when the paid time would have gone on. */
  endedOn?: string;
};

/** How Stretch+ ended for someone who had it, or nothing. */
export const getLapse = (
  access: StretchState['access'],
  now: number,
): Lapse | undefined => {
  const { endsAt, isActive = false } = access?.subscription ?? {};

  if (!access || isActive || endsAt === undefined) {
    return undefined;
  }

  if (endsAt > now) {
    return {};
  }

  // Without an answer from after the end, it may have renewed.
  return access.checkedAt < endsAt ? undefined : { endedOn: getDay(endsAt) };
};
