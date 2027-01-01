import { type ColorName, colors, type Theme } from '@shared/utils';
import { type Fonts, setFonts } from './fonts';

type Options = { fonts?: Fonts };

type Palette = Partial<Record<Theme, Partial<Record<ColorName, string>>>>;

const configured = { ...colors };

/** Replaces the default colors and fonts with an app's own. Call once, before the first render. */
export const configureTheme = (
  palette: Palette,
  { fonts = {} }: Options = {},
): void => {
  configured.dark = { ...colors.dark, ...palette.dark };
  configured.light = { ...colors.light, ...palette.light };
  setFonts(fonts);
};

export const getColors = (theme: Theme) => configured[theme];
