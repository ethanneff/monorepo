import { addDays, getTimeAt, setClockOffset } from '@shared/time';
import { useDay } from '@/store/store';

/** A Monday. */
export const MONDAY = '2027-01-04';

/** Sets the app's clock, in the phone's own time zone. */
export const travel = (day: string, hour = 8, minute = 0): void => {
  setClockOffset(getTimeAt(day, { hour, minute }) - Date.now());
};

/** The time on a day, in milliseconds. */
export const at = (day: string, hour = 8, minute = 0): number =>
  getTimeAt(day, { hour, minute });

/** Finishes a block on each of these days, counted from Monday. */
export const finishOn = (days: number[], blockId = 'morning'): void => {
  for (const count of days) {
    travel(addDays(MONDAY, count), blockId === 'night' ? 21 : 8);
    useDay.getState().actions.tickAll(blockId);
  }
};

/** Empties the store, and begins on Monday morning. */
export const startOver = (): void => {
  const { begin, forget } = useDay.getState().actions;

  forget();
  travel(MONDAY);
  begin('Sunny');
};
