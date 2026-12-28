import { Platform, type TextStyle } from 'react-native';

/** A font family for each weight. Give only the weights the app bundles. */
export type Fonts = Partial<
  Record<FontRole, Partial<Record<FontWeight, string>>>
>;

type FontRole = 'body' | 'code' | 'headings';

type FontWeight =
  'bold' | 'extrabold' | 'light' | 'medium' | 'regular' | 'semibold';

const fontWeights = {
  bold: '700',
  extrabold: '800',
  light: '300',
  medium: '500',
  regular: '400',
  semibold: '600',
} satisfies Record<FontWeight, TextStyle['fontWeight']>;

const configured: { fonts: Fonts } = { fonts: {} };

export const setFonts = (fonts: Fonts): void => {
  configured.fonts = fonts;
};

/** The app's font for this weight, or the system font at the same weight. */
export const getFont = (role: FontRole, weight: FontWeight): TextStyle => {
  const fontFamily = configured.fonts[role]?.[weight];
  // The web apps show every variant at the regular weight.
  return !fontFamily && Platform.OS === 'web'
    ? {}
    : { fontFamily, fontWeight: fontWeights[weight] };
};
