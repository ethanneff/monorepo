import { type SavedState, toSaved } from '@/store/saved';
import { useDay } from '@/store/store';

/** What one phone has in its files, put aside while another is used. */
export const putAside = (): SavedState =>
  // As text, because that is how a phone keeps it, without what is empty.
  // eslint-disable-next-line unicorn/prefer-structured-clone
  JSON.parse(JSON.stringify(toSaved(useDay.getState()))) as SavedState;

export const pickUp = ({ ticks, ...state }: SavedState): void => {
  useDay.getState().actions.forget();
  useDay.setState({
    ...state,
    ticks: Object.fromEntries(
      ticks.map(([day, stepId, isDone, wasCore, updatedAt]) => [
        `${day} ${stepId}`,
        {
          day,
          isDone: isDone === 1,
          stepId,
          updatedAt,
          wasCore: wasCore === 1,
        },
      ]),
    ),
  });
};
