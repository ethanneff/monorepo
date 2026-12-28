import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useState } from 'react';
import { type Comfort } from '@/types';
import { OptionTile } from '@/ui/OptionTile';

const levels: { detail: string; level: Comfort; title: string }[] = [
  { detail: 'Small things, close to home', level: 1, title: 'Gentle' },
  { detail: 'A little outside your routine', level: 2, title: 'Curious' },
  { detail: 'Things you’d tell a friend about', level: 3, title: 'Bold' },
];

export const ExampleOptions = () => {
  const [comfort, setComfort] = useState<Comfort>(2);

  const choose = useCallback(
    (level: Comfort) => () => {
      setComfort(level);
    },
    [],
  );

  return (
    <View
      accessibilityRole="radiogroup"
      gap={spacing.$12}
    >
      {levels.map(({ detail, level, title }) => (
        <OptionTile
          checked={level === comfort}
          detail={detail}
          key={level}
          onPress={choose(level)}
          role="radio"
          title={title}
        />
      ))}
    </View>
  );
};
