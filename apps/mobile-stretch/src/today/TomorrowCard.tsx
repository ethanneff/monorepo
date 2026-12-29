import { spacing } from '@shared/utils';
import { useMemo } from 'react';
import { useStretch } from '@/store/store';
import { GradientCard } from '@/ui/GradientCard';
import { Words } from '@/ui/Words';
import { describeTime } from './describeTime';
import { getTomorrow } from './getTomorrow';

type Properties = { readonly day: string; readonly isPlus: boolean };

/** Tomorrow's kind of challenge. The challenge itself stays closed. */
export const TomorrowCard = ({ day, isPlus }: Properties) => {
  const choices = useStretch((state) => state.choices);
  const entries = useStretch((state) => state.entries);
  const journey = useStretch((state) => state.journey);
  const seed = useStretch((state) => state.seed);
  const next = useMemo(
    () => getTomorrow({ choices, entries, journey, seed }, day, isPlus),
    [choices, day, entries, isPlus, journey, seed],
  );
  // Whichever comes, its kind is the same.
  const category = next.at(0)?.category;
  const title = `Tomorrow: something ${category ?? 'new'}`;
  const detail = describeTime(next, choices.hard);

  return (
    <GradientCard
      accessibilityLabel={`${title}. ${detail}`}
      colors={category}
      justifyContent="space-between"
      minHeight={spacing.$176}
    >
      <Words
        isOnGradient
        size="challengeMedium"
        title={title}
      />
      <Words
        isOnGradient
        title={detail}
      />
    </GradientCard>
  );
};
