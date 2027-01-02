import { useDay } from '@/store/store';
import { Panel } from '@/ui/Panel';

/** Says so when the phone is too full to keep what someone just did. */
export const SaveWarning = () => {
  // Each change is saved before the screens hear of it.
  useDay();

  return useDay.isSaved() ? null : (
    <Panel
      detail="Make some room on it, then tick something again. Until then, closing the app can lose what you just did."
      title="Your phone could not save this"
      tone="chart3"
    />
  );
};
