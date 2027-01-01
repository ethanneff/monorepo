import { View } from '@shared/components';
import { useNewPart } from './useNewPart';
import { Words } from './Words';

type Properties = {
  /** For a part that replaced another: the page and a screen reader go here. */
  readonly isNew?: boolean;
  readonly isOnGradient?: boolean;
  readonly size: 'section' | 'title';
  /** What a screen reader says instead. It starts with the title. */
  readonly spoken?: string;
  readonly textAlign?: 'center';
  readonly title: string;
};

/** Text a screen reader can jump to. */
export const Heading = ({
  isNew = false,
  isOnGradient,
  size,
  spoken,
  textAlign,
  title,
}: Properties) => {
  const ref = useNewPart(isNew);

  return (
    <View
      accessibilityLabel={spoken ?? title}
      accessibilityRole="header"
      accessible
      flexShrink={1}
      ref={ref}
    >
      <Words
        isOnGradient={isOnGradient}
        size={size}
        textAlign={textAlign}
        title={title}
      />
    </View>
  );
};
