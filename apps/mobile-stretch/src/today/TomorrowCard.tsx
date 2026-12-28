import { Gradient, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useMemo } from 'react';
import { useStretch } from '@/store/store';
import { gradients } from '@/theme';
import { Words } from '@/ui/Words';
import { count } from './count';
import { getTomorrow } from './getTomorrow';

type Properties = { readonly day: string; readonly isPlus: boolean };

/** Tomorrow's kind of challenge. The challenge itself stays closed. */
export const TomorrowCard = ({ day, isPlus }: Properties) => {
  const choices = useStretch((state) => state.choices);
  const entries = useStretch((state) => state.entries);
  const journey = useStretch((state) => state.journey);
  const seed = useStretch((state) => state.seed);
  const tomorrow = useMemo(
    () => getTomorrow({ choices, entries, journey, seed }, day, isPlus),
    [choices, day, entries, isPlus, journey, seed],
  );
  const title = `Tomorrow: something ${tomorrow?.category ?? 'new'}`;
  const detail = tomorrow ? `About ${count(tomorrow.minutes, 'minute')}` : '';

  return (
    <Gradient
      accessibilityLabel={`${title}. ${detail}`}
      accessible
      borderCurve="continuous"
      borderRadius={28}
      padding={spacing.$24}
      stops={gradients[tomorrow?.category ?? 'dusk']}
    >
      <View
        gap={spacing.$32}
        justifyContent="space-between"
        minHeight={spacing.$128}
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
      </View>
    </Gradient>
  );
};
