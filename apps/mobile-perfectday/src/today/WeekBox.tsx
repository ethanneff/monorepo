import { View } from '@shared/components';
import { type Span } from '@/rules/progress';
import { count } from '@/ui/format';
import { Words } from '@/ui/Words';

/** What someone did in one week. */
export const WeekBox = ({
  span,
  title,
}: {
  readonly span: Span;
  readonly title: string;
}) => (
  <View
    flex={1}
    gap={2}
    minWidth={120}
  >
    <Words
      color="mutedForeground"
      title={title}
      variant="note"
    />
    <Words
      title={count(span.steps, 'step')}
      variant="section"
    />
    <Words
      title={`on ${count(span.days, 'day')}`}
      variant="note"
    />
  </View>
);
