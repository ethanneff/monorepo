import { View } from '@shared/components';
import { Words } from './Words';

/** A name with its value beside it. */
export const Fact = ({
  label,
  value,
}: {
  readonly label: string;
  readonly value: string;
}) => (
  <View
    flexDirection="row"
    flexWrap="wrap"
    gap={8}
    justifyContent="space-between"
  >
    <Words
      color="mutedForeground"
      title={label}
    />
    <Words
      strong
      title={value}
    />
  </View>
);
