import { type IconName, useTheme, View } from '@shared/components';
import { Glyph } from '@/ui/Glyph';
import { Words } from '@/ui/Words';

export type Fact = { icon: IconName; text: string };

type Properties = { readonly facts: Fact[] };

/** Short true things, one under the other. */
export const FactList = ({ facts }: Properties) => {
  const { colors, spacing } = useTheme();

  return (
    <View gap={spacing.$12}>
      {facts.map(({ icon, text }) => (
        <View
          accessibilityLabel={text}
          accessible
          flexDirection="row"
          gap={spacing.$12}
          key={text}
        >
          <Glyph
            color={colors.primary}
            name={icon}
            size={24}
          />
          <View flex={1}>
            <Words title={text} />
          </View>
        </View>
      ))}
    </View>
  );
};
