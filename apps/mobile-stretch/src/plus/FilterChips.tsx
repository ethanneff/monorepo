import { Row, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { SectionTitle } from '@/ui/SectionTitle';
import { FilterChip } from './FilterChip';

type Properties<Value> = {
  readonly onChange: (value: Value) => void;
  readonly options: { title: string; value: Value }[];
  readonly title: string;
  readonly value: Value;
};

/** One choice out of a few short ones. */
export const FilterChips = <Value,>({
  onChange,
  options,
  title,
  value,
}: Properties<Value>) => (
  <View gap={spacing.$12}>
    <SectionTitle title={title} />
    <View
      accessibilityLabel={title}
      accessibilityRole="radiogroup"
    >
      <Row gap={spacing.$8}>
        {options.map((option) => (
          <FilterChip
            checked={option.value === value}
            key={option.title}
            onChange={onChange}
            title={option.title}
            value={option.value}
          />
        ))}
      </Row>
    </View>
  </View>
);
