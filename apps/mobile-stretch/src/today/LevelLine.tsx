import { useTheme, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { type Category } from '@/types';
import { categories } from '@/ui/categories';
import { Glyph } from '@/ui/Glyph';
import { Words } from '@/ui/Words';
import { count } from './count';

type Properties = {
  readonly category: Category;
  readonly isNew: boolean;
  readonly level: number;
  readonly toNext: number;
};

/** The level of one kind of challenge. */
export const LevelLine = ({ category, isNew, level, toNext }: Properties) => {
  const { colors } = useTheme();
  const { color, icon, title } = categories[category];
  const name = `${title} level ${level}`;
  const detail = `${count(toNext, 'point')} to level ${level + 1}`;

  return (
    <View
      accessibilityLabel={`${isNew ? 'New: ' : ''}${name}, ${detail}`}
      accessible
      alignItems="center"
      flexDirection="row"
      gap={spacing.$16}
    >
      <Glyph
        color={colors[color]}
        name={icon}
        size={24}
      />
      <View
        flex={1}
        gap={spacing.$2}
      >
        <Words
          size="strong"
          title={isNew ? `You reached ${name}` : name}
        />
        <Words
          size="detail"
          title={detail}
        />
      </View>
    </View>
  );
};
