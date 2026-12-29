import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { type ReactNode } from 'react';
import { SectionTitle } from '@/ui/SectionTitle';
import { type Action, TextAction } from '@/ui/TextAction';
import { Words } from '@/ui/Words';

type Properties = {
  /** Where it is solved. */
  readonly action?: Action;
  readonly answer: string;
  /** What came of the action. */
  readonly children?: ReactNode;
  readonly title: string;
};

/** Something people ask, in their words, and what to do about it. */
export const Question = ({ action, answer, children, title }: Properties) => {
  const handleAction = action?.onPress;

  return (
    <View gap={spacing.$4}>
      <SectionTitle title={title} />
      <Words title={answer} />
      {action && handleAction ? (
        <TextAction
          onPress={handleAction}
          title={action.title}
        />
      ) : null}
      {children}
    </View>
  );
};
