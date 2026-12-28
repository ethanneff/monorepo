import { type ColorName } from '@shared/utils';
// eslint-disable-next-line no-restricted-imports
import { Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { useTypography } from '../Text/useTypography';
import { useTheme } from '../Theme/useTheme';
import { type Variant } from './utilities';

type Properties = {
  readonly accessible?: boolean;
  readonly color?: ColorName;
  readonly ellipsizeMode?: TextProps['ellipsizeMode'];
  readonly numberOfLines?: TextProps['numberOfLines'];
  readonly selectable?: boolean;
  readonly style?: TextStyle;
  readonly textAlign?: TextStyle['textAlign'];
  readonly textDecorationColor?: ColorName;
  readonly textDecorationLine?: TextStyle['textDecorationLine'];
  readonly textDecorationStyle?: TextStyle['textDecorationStyle'];
  readonly textTransform?: TextStyle['textTransform'];
  readonly title: string;
  readonly variant?: Variant;
};

export const Text = ({
  accessible,
  color = 'foreground',
  ellipsizeMode,
  numberOfLines,
  selectable = false,
  style,
  textAlign = 'left',
  textDecorationColor,
  textDecorationLine,
  textDecorationStyle,
  textTransform,
  title,
  variant = 'p',
}: Properties) => {
  const { colors } = useTheme();
  const typography = useTypography(variant);

  return (
    <RNText
      accessible={accessible}
      ellipsizeMode={ellipsizeMode}
      numberOfLines={numberOfLines}
      selectable={selectable}
      style={{
        ...typography,
        color: colors[color],
        textAlign,
        textDecorationColor,
        textDecorationLine,
        textDecorationStyle,
        textTransform,
        ...style,
      }}
    >
      {title}
    </RNText>
  );
};
