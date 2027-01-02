import { ME } from '@/store/state';
import { useDay } from '@/store/store';
import { YouPage } from './YouPage';

/** Empty for the moment after everything is deleted and before the page is gone. */
export const YouScreen = () => {
  const hasBegun = useDay((state) => Object.hasOwn(state.profiles, ME));

  return hasBegun ? <YouPage /> : null;
};
