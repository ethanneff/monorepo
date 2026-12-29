import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Heading } from './Heading';
import { type Action, TextAction } from './TextAction';

type Properties = {
  readonly action?: Action;
  /** For a part that replaced another: the page and a screen reader go here. */
  readonly isNew?: boolean;
  readonly title: string;
};

export const SectionTitle = ({ action, isNew, title }: Properties) => {
  const handleAction = action?.onPress;

  return (
    <View
      alignItems="center"
      columnGap={spacing.$16}
      flexDirection="row"
      flexWrap="wrap"
      justifyContent="space-between"
    >
      <Heading
        isNew={isNew}
        size="section"
        title={title}
      />
      {action && handleAction ? (
        <TextAction
          onPress={handleAction}
          title={action.title}
        />
      ) : null}
    </View>
  );
};
