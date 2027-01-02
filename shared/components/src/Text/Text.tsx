import { type ColorName } from '@shared/utils';
import { type Ref } from 'react';
import {
  type HostInstance,
  // eslint-disable-next-line no-restricted-imports
  Text as RNText,
  type TextProps,
  type TextStyle,
} from 'react-native';
import { useTypography } from '../Text/useTypography';
import { useTheme } from '../Theme/useTheme';
import { type Variant } from './utilities';

type Properties = {
  readonly accessibilityRole?: TextProps['accessibilityRole'];
  readonly accessible?: boolean;
  /** Makes the text smaller when it doesn't fit its lines. */
  readonly adjustsFontSizeToFit?: boolean;
  readonly color?: ColorName;
  readonly ellipsizeMode?: TextProps['ellipsizeMode'];
  /** How much larger than usual the phone's text size may make it. */
  readonly maxFontSizeMultiplier?: TextProps['maxFontSizeMultiplier'];
  readonly numberOfLines?: TextProps['numberOfLines'];
  readonly onLayout?: TextProps['onLayout'];
  readonly ref?: Ref<HostInstance>;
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
  accessibilityRole,
  accessible,
  adjustsFontSizeToFit,
  color = 'foreground',
  ellipsizeMode,
  maxFontSizeMultiplier,
  numberOfLines,
  onLayout,
  ref,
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
      accessibilityRole={accessibilityRole}
      accessible={accessible}
      adjustsFontSizeToFit={adjustsFontSizeToFit}
      ellipsizeMode={ellipsizeMode}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      numberOfLines={numberOfLines}
      onLayout={onLayout}
      ref={ref}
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
