import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { type Challenge } from '@/challenges/types';
import { useStretch } from '@/store/store';
import { categories } from '@/ui/categories';
import { OptionTile } from '@/ui/OptionTile';
import { SectionTitle } from '@/ui/SectionTitle';
import { Words } from '@/ui/Words';
import { describeExtra, getExtraText } from './describeExtra';
import { type ExtrasGroup } from './extrasCopy';

type Properties = {
  readonly chosen: Challenge;
  readonly groups: ExtrasGroup[];
  readonly onChoose: (id: string) => void;
};

/** The challenges to pick one from. */
export const ExtrasGroups = ({ chosen, groups, onChoose }: Properties) => {
  const prefersEasier = useStretch((state) => state.prefersEasier);

  const choose = useCallback(
    (id: string) => () => {
      onChoose(id);
    },
    [onChoose],
  );

  return (
    <View
      accessibilityLabel="Pick one"
      accessibilityRole="radiogroup"
      gap={spacing.$24}
    >
      {groups.map(({ challenges, detail = '', title }) => (
        <View
          gap={spacing.$12}
          key={title ?? 'new'}
        >
          {title === undefined ? null : (
            <View gap={spacing.$2}>
              <SectionTitle title={title} />
              <Words
                color="mutedForeground"
                title={detail}
              />
            </View>
          )}
          {challenges.map((challenge) => (
            <OptionTile
              checked={challenge === chosen}
              detail={describeExtra(challenge, prefersEasier)}
              icon={categories[challenge.category].icon}
              iconColor={categories[challenge.category].color}
              key={challenge.id}
              onPress={choose(challenge.id)}
              role="radio"
              title={getExtraText(challenge, prefersEasier)}
            />
          ))}
        </View>
      ))}
    </View>
  );
};
