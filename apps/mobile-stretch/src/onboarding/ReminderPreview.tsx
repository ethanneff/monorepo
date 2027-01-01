import { useTheme, View } from '@shared/components';
import { Words } from '@/ui/Words';

type Properties = { readonly body: string; readonly title: string };

/** What the lock screen will show, before the phone asks to show it. */
export const ReminderPreview = ({ body, title }: Properties) => {
  const { borderRadius, colors, spacing } = useTheme();

  return (
    <View
      accessibilityLabel={`It looks like this: ${title}. ${body}`}
      accessible
      gap={spacing.$8}
    >
      <Words
        size="detail"
        title="It looks like this"
      />
      <View
        backgroundColor={colors.muted}
        borderRadius={borderRadius.$16}
        gap={spacing.$2}
        padding={spacing.$16}
      >
        <Words
          size="strong"
          title={title}
        />
        <Words title={body} />
      </View>
    </View>
  );
};
