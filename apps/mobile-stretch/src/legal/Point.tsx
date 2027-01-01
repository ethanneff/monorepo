import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Words } from '@/ui/Words';

/** One line of a list. */
export const Point = ({ words }: { readonly words: string }) => (
  <View
    columnGap={spacing.$12}
    flexDirection="row"
  >
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Words
        color="mutedForeground"
        title="•"
      />
    </View>
    <View flex={1}>
      <Words title={words} />
    </View>
  </View>
);
