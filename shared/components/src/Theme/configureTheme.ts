import { type ColorName, colors, type Theme } from '@shared/utils';

type Palette = Partial<Record<Theme, Partial<Record<ColorName, string>>>>;

const configured = { ...colors };

/** Replaces the default colors with an app's own. Call once, before the first render. */
export const configureTheme = (palette: Palette): void => {
  configured.dark = { ...colors.dark, ...palette.dark };
  configured.light = { ...colors.light, ...palette.light };
};

export const getColors = (theme: Theme) => configured[theme];
