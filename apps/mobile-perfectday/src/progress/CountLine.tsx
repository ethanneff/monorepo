import { View } from '@shared/components';
import { Bar } from '@/ui/Bar';
import { Words } from '@/ui/Words';

/** How often something was done: in words, and as a bar. */
export const CountLine = ({
  done,
  name,
  of,
}: {
  readonly done: number;
  readonly name: string;
  readonly of: number;
}) => (
  <View
    accessibilityLabel={`${name}, ${done} of ${of}`}
    accessible
    gap={4}
  >
    <View
      flexDirection="row"
      gap={12}
      justifyContent="space-between"
    >
      <Words
        grow
        title={name}
      />
      <Words
        color="mutedForeground"
        title={`${done} of ${of}`}
      />
    </View>
    <Bar share={of === 0 ? 0 : done / of} />
  </View>
);
