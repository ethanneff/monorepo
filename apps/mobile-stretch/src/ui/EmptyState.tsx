import { type IconName, useTheme, View } from '@shared/components';
import { ActionButton } from './ActionButton';
import { Glyph } from './Glyph';
import { Heading } from './Heading';
import { type Action } from './TextAction';
import { Words } from './Words';

type Properties = {
  readonly action?: Action;
  readonly detail: string;
  readonly icon?: IconName;
  readonly title: string;
};

/** Says what will be here and how to start. Fills the page it is alone on. */
export const EmptyState = ({ action, detail, icon, title }: Properties) => {
  const { colors, spacing } = useTheme();
  const handleAction = action?.onPress;

  return (
    <View
      alignItems="center"
      flexGrow={1}
      gap={spacing.$24}
      justifyContent="center"
      paddingVertical={spacing.$40}
    >
      {icon ? (
        <Glyph
          color={colors.primary}
          name={icon}
          size="large"
        />
      ) : null}
      <View gap={spacing.$8}>
        <Heading
          size="section"
          textAlign="center"
          title={title}
        />
        <Words
          color="mutedForeground"
          textAlign="center"
          title={detail}
        />
      </View>
      {action && handleAction ? (
        <ActionButton
          onPress={handleAction}
          title={action.title}
        />
      ) : null}
    </View>
  );
};
