import { useTheme } from '@shared/components';
// The shared one follows the keyboard, which a row of choices doesn't need.
// eslint-disable-next-line no-restricted-imports
import { ScrollView } from 'react-native';
import { FilterChip } from './FilterChip';

type Properties<Value> = {
  readonly onChange: (value: Value) => void;
  readonly options: { title: string; value: Value }[];
  /** Read out, not shown. The options have to say what they are about. */
  readonly title: string;
  readonly value: Value;
};

/** One choice out of a few short ones, on a line that scrolls sideways. */
export const FilterChips = <Value,>({
  onChange,
  options,
  title,
  value,
}: Properties<Value>) => {
  const { spacing } = useTheme();

  return (
    <ScrollView
      accessibilityLabel={title}
      accessibilityRole="radiogroup"
      contentContainerStyle={{
        gap: spacing.$8,
        paddingHorizontal: spacing.$24,
      }}
      horizontal
      showsHorizontalScrollIndicator={false}
      // Up to the edges of the screen, so a cut choice shows there are more.
      style={{ flexGrow: 0, marginHorizontal: -spacing.$24 }}
    >
      {options.map((option) => (
        <FilterChip
          checked={option.value === value}
          key={option.title}
          onChange={onChange}
          title={option.title}
          value={option.value}
        />
      ))}
    </ScrollView>
  );
};
