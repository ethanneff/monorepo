import { type IconName, useTheme, View } from '@shared/components';
import { Fragment } from 'react';
import { Glyph } from './Glyph';
import { useTextSize } from './useTextSize';
import { Words } from './Words';

type Properties = {
  readonly detail?: string;
  readonly icon?: IconName;
  readonly isDestructive: boolean;
  readonly title: string;
  readonly value?: string;
};

/** What a `ListRow` says, from its icon to its value. */
export const RowParts = ({
  detail,
  icon,
  isDestructive,
  title,
  value,
}: Properties) => {
  const { colors, spacing } = useTheme();
  const { isLarge } = useTextSize();
  const valueWords =
    value === undefined ? null : (
      <Words
        color="mutedForeground"
        title={value}
      />
    );

  return (
    <Fragment>
      {icon ? (
        <Glyph
          color={isDestructive ? colors.destructive : colors.primary}
          name={icon}
          size={24}
        />
      ) : null}
      <View
        flex={1}
        gap={spacing.$2}
      >
        <Words
          color={isDestructive ? 'destructive' : 'foreground'}
          size="strong"
          title={title}
        />
        {detail === undefined ? null : (
          <Words
            size="detail"
            title={detail}
          />
        )}
        {isLarge ? valueWords : null}
      </View>
      {isLarge ? null : valueWords}
    </Fragment>
  );
};
