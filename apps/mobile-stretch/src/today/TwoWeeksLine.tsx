import { useStretch } from '@/store/store';
import { Words } from '@/ui/Words';
import { describeTwoWeeks } from './describeTwoWeeks';

/** What two weeks came to, on the day they are full. */
export const TwoWeeksLine = ({ day }: { readonly day: string }) => {
  const entries = useStretch((state) => state.entries);

  return (
    <Words
      color="mutedForeground"
      title={describeTwoWeeks(Object.values(entries), day)}
    />
  );
};
