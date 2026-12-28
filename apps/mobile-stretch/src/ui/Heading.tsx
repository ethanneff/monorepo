import { View } from '@shared/components';
import { Words } from './Words';

type Properties = {
  readonly size: 'section' | 'title';
  readonly textAlign?: 'center';
  readonly title: string;
};

/** Text a screen reader can jump to. */
export const Heading = ({ size, textAlign, title }: Properties) => (
  <View
    accessibilityLabel={title}
    accessibilityRole="header"
    accessible
    flexShrink={1}
  >
    <Words
      size={size}
      textAlign={textAlign}
      title={title}
    />
  </View>
);
