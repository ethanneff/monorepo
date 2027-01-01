import { useTheme, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { type ReactNode } from 'react';
import { type Action, TextAction } from '@/ui/TextAction';
import { Words } from '@/ui/Words';

type Properties = {
  readonly actions: Action[];
  /** What an action brought, such as a problem. */
  readonly children?: ReactNode;
  readonly text: string;
  readonly title: string;
};

/** Something above the challenge that waits for a decision. */
export const NoteCard = ({ actions, children, text, title }: Properties) => {
  const { borderRadius, colors } = useTheme();

  return (
    <View
      backgroundColor={colors.muted}
      borderRadius={borderRadius.$16}
      paddingBottom={actions.length > 0 ? 0 : spacing.$16}
      paddingHorizontal={spacing.$16}
      paddingTop={spacing.$16}
    >
      <View gap={spacing.$4}>
        <Words
          size="strong"
          title={title}
        />
        <Words
          color="mutedForeground"
          title={text}
        />
      </View>
      {children}
      <View
        columnGap={spacing.$24}
        flexDirection="row"
        flexWrap="wrap"
      >
        {actions.map(({ onPress: handlePress, title: name }) => (
          <TextAction
            key={name}
            onPress={handlePress}
            title={name}
          />
        ))}
      </View>
    </View>
  );
};
