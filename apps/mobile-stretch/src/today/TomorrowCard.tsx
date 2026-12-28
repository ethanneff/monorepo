import { spacing } from '@shared/utils';
import { useMemo } from 'react';
import { useStretch } from '@/store/store';
import { GradientCard } from '@/ui/GradientCard';
import { Words } from '@/ui/Words';
import { describeMinutes } from '@/words';
import { getTomorrow } from './getTomorrow';

type Properties = { readonly day: string; readonly isPlus: boolean };

/** Tomorrow's kind of challenge. The challenge itself stays closed. */
export const TomorrowCard = ({ day, isPlus }: Properties) => {
  const choices = useStretch((state) => state.choices);
  const entries = useStretch((state) => state.entries);
  const journey = useStretch((state) => state.journey);
  const prefersEasier = useStretch((state) => state.prefersEasier);
  const seed = useStretch((state) => state.seed);
  const tomorrow = useMemo(
    () => getTomorrow({ choices, entries, journey, seed }, day, isPlus),
    [choices, day, entries, isPlus, journey, seed],
  );
  const title = `Tomorrow: something ${tomorrow?.category ?? 'new'}`;
  const showsEasier = prefersEasier && tomorrow?.easier !== undefined;
  const detail = tomorrow
    ? `About ${describeMinutes({ ...tomorrow, trip: showsEasier ? undefined : tomorrow.trip })}`
    : '';

  return (
    <GradientCard
      accessibilityLabel={`${title}. ${detail}`}
      colors={tomorrow?.category}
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
