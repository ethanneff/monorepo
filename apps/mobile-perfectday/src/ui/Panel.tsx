import { Touchable, useTheme, View } from '@shared/components';
import { type ColorName } from '@shared/utils';
import { Fragment, type ReactNode } from 'react';
import { radius } from '@/theme';
import { Words } from './Words';

type Properties = {
  readonly action?: string;
  readonly children?: ReactNode;
  readonly detail?: string;
  readonly onPress?: () => void;
  readonly title?: string;
  readonly tone?: ColorName;
};

/** A colored box. With `onPress` all of it is a button. */
export const Panel = ({
  action,
  children,
  detail,
  onPress,
  title,
  tone = 'secondary',
}: Properties) => {
  const { colors } = useTheme();
  const style = {
    backgroundColor: colors[tone],
    borderRadius: radius.box,
    gap: 4,
    paddingHorizontal: 18,
    paddingVertical: 14,
  };
  const content = (
    <Fragment>
      {title === undefined ? null : (
        <Words
          strong
          title={title}
        />
      )}
      {detail === undefined ? null : (
        <Words
          title={detail}
          variant="note"
        />
      )}
      {children}
      {action === undefined ? null : (
        <Words
          strong
          title={action}
          variant="note"
        />
      )}
    </Fragment>
  );

  return onPress ? (
    <Touchable
      accessibilityLabel={[title, detail, action]
        .filter((text) => text !== undefined)
        .map((text) => text.replace(/[!.?]$/u, ''))
        .join('. ')}
      accessibilityRole="button"
      onPress={onPress}
      style={{ ...style, minHeight: 48 }}
    >
      {content}
    </Touchable>
  ) : (
    <View style={style}>{content}</View>
  );
};
