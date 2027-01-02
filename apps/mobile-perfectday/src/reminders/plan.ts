import { type OneTimeReminder } from '@shared/services';
import { addDays, getDay, getLocal, getTimeAt } from '@shared/time';
import { getLibraryBlock } from '@/library/blocks';
import { describeBlock } from '@/library/texts';
import { getBlockDay, getBlocks, getSteps } from '@/rules/blocks';
import { DAY_STARTS, getAppDay, getWeekday } from '@/rules/day';
import { getWeekdays } from '@/rules/pace';
import { countTrial } from '@/rules/trial';
import { ME, type State } from '@/store/state';
import { type Block, type Clock } from '@/types';
import { count, formatClock, formatWeekday } from '@/ui/format';
import { sayReminder } from './texts';

/** Every reminder's ID starts with this. */
export const PREFIX = 'block:';
export const TRIAL = 'trial:';

/** An iPhone keeps 64 at most, for the whole app. */
const MOST = 60;
/** After this many days without opening the app, it stays quiet. */
const DAYS = 14;

/** What someone wrote never stands on a locked screen, so own blocks stay unnamed. */
const getText = (
  state: State,
  block: Block,
  day: string,
): Pick<OneTimeReminder, 'body' | 'title'> => {
  const known = getLibraryBlock(block.id);
  const steps = count(getSteps(state, block.id).length, 'small step');
  const profile = Object.hasOwn(state.profiles, ME)
    ? state.profiles[ME]
    : undefined;
  const hasPet = profile?.hasPet === true;

  return {
    body: hasPet ? `${known?.name ?? 'Your block'}: ${steps}.` : `${steps}.`,
    title: sayReminder({
      block: known?.name ?? 'your block',
      day,
      need: describeBlock(block).need,
      petName: hasPet ? profile.petName : undefined,
    }),
  };
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** The day before the last one, at ten, so there is time to decide. */
const TRIAL_NOTICE = 2;
const TEN: Clock = { hour: 10, minute: 0 };

/** One reminder before a free time ends and is paid for. */
export const planTrialEnd = (
  state: Pick<State, 'blocks' | 'plus' | 'steps' | 'ticks'>,
  now: number,
): OneTimeReminder[] => {
  const { endsAt, isTrial, willRenew } = state.plus?.subscription ?? {};

  if (!isTrial || !willRenew || endsAt === undefined) {
    return [];
  }

  const day = addDays(getDay(endsAt), -TRIAL_NOTICE);
  const at = getTimeAt(day, TEN);
  const done = countTrial(state);
  const won =
    done === 0 ? '' : `You finished what Plus opened ${count(done, 'time')}. `;
  // Apple asks for a full day.
  const last = getLocal(endsAt - DAY_MS);

  return at > now
    ? [
        {
          at,
          body: `${won}To stop it, cancel in the store before ${formatWeekday(last.day)}, ${formatClock(last)}.`,
          id: `${TRIAL}end`,
          title: 'Your free month ends soon, and Plus is paid',
        },
      ]
    : [];
};

/** One reminder a day for each block with a time, and none once it is done. */
export const planReminders = (state: State, now: number): OneTimeReminder[] => {
  const today = getAppDay(now);
  const blocks = getBlocks(state)
    .map((block) => ({ block, time: block.remindAt }))
    .filter(
      (item): item is { block: Block; time: Clock } => item.time !== undefined,
    );
  const days = Math.min(DAYS, Math.floor(MOST / Math.max(1, blocks.length)));

  return blocks.flatMap(({ block, time }) =>
    Array.from({ length: days }, (_, index) => addDays(today, index))
      .map((day) => ({
        // At 1 am the clock already shows the next date.
        clock: { day: time.hour < DAY_STARTS ? addDays(day, 1) : day, ...time },
        day,
      }))
      .map(({ clock, day }) => ({
        at: getTimeAt(clock.day, clock),
        clock,
        day,
      }))
      .filter(
        ({ at, day }) =>
          at > now &&
          (getWeekdays(block)?.includes(getWeekday(day)) ?? true) &&
          getBlockDay(state, block.id, day)?.isDone !== true,
      )
      .map(({ at, clock, day }) => ({
        at,
        // After a flight it still comes when clocks there show this.
        clock,
        id: `${PREFIX}${block.id}:${day}`,
        ...getText(state, block, day),
      })),
  );
};
