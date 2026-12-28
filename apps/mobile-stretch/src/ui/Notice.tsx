import { type IconName, useTheme, View } from '@shared/components';
import { Announcement } from './Announcement';
import { Glyph } from './Glyph';
import { type Action, TextAction } from './TextAction';
import { Words } from './Words';

type Properties = {
  readonly action?: Action;
  /** For the answer to something the person just did. It is read out, as an error is. */
  readonly isNew?: boolean;
  readonly text: string;
  readonly tone?: 'error' | 'info' | 'offline';
};

const icons: Record<NonNullable<Properties['tone']>, IconName> = {
  error: 'alert-circle-outline',
  info: 'information-outline',
  offline: 'cloud-off-outline',
};

export const Notice = ({
  action,
  isNew = false,
  text,
  tone = 'info',
}: Properties) => {
  const { borderRadius, colors, spacing } = useTheme();
  const handleAction = action?.onPress;
  const isError = tone === 'error';

  return (
    <View
      backgroundColor={colors.muted}
      borderRadius={borderRadius.$16}
      flexDirection="row"
      gap={spacing.$12}
      paddingHorizontal={spacing.$16}
    >
      {isError || isNew ? <Announcement text={text} /> : null}
      <View paddingVertical={spacing.$16}>
        <Glyph
          color={isError ? colors.destructive : colors.mutedForeground}
          name={icons[tone]}
          size={24}
        />
      </View>
      <View
        flex={1}
        paddingBottom={action ? 0 : spacing.$16}
        paddingTop={spacing.$16}
      >
        <View
          accessibilityLabel={text}
          accessibilityRole={isError ? 'alert' : 'text'}
          accessible
        >
          <Words title={text} />
        </View>
        {action && handleAction ? (
          <TextAction
            onPress={handleAction}
            title={action.title}
          />
        ) : null}
      </View>
    </View>
  );
};
