import { type Fonts } from '@shared/components';
import { useStore } from '@shared/store';
import { type ColorName, type Theme } from '@shared/utils';
import { type TextStyle, type ViewStyle } from 'react-native';

/** `border` is for lines that only divide. The edge of a control is `input`. */
export const palette = {
  dark: {
    accent: '#52304f',
    accentForeground: '#fbefe6',
    background: '#1d1024',
    border: '#47304f',
    card: '#2b1933',
    cardForeground: '#fbefe6',
    chart1: '#ff8a70',
    chart2: '#f587b0',
    chart3: '#cf9bea',
    chart4: '#f2b45c',
    chart5: '#a79cf0',
    destructive: '#ff9a8b',
    foreground: '#fbefe6',
    input: '#86688f',
    muted: '#372240',
    mutedForeground: '#c9b0c2',
    popover: '#2b1933',
    popoverForeground: '#fbefe6',
    primary: '#ddb0f2',
    primaryForeground: '#25122e',
    ring: '#ddb0f2',
    secondary: '#372240',
    secondaryForeground: '#fbefe6',
  },
  light: {
    accent: '#fbdccf',
    accentForeground: '#2e1a35',
    background: '#fff6ec',
    border: '#ebd9ce',
    card: '#fffdfa',
    cardForeground: '#2e1a35',
    chart1: '#c8452f',
    chart2: '#b8366e',
    chart3: '#7c3c94',
    chart4: '#a86400',
    chart5: '#5b4fa8',
    destructive: '#b3261e',
    foreground: '#2e1a35',
    input: '#a5867c',
    muted: '#f8e8dc',
    mutedForeground: '#6e5468',
    popover: '#fffdfa',
    popoverForeground: '#2e1a35',
    primary: '#7c3c94',
    primaryForeground: '#ffffff',
    ring: '#7c3c94',
    secondary: '#f8e8dc',
    secondaryForeground: '#2e1a35',
  },
} satisfies Record<Theme, Partial<Record<ColorName, string>>>;

/** Color stops, first to last. `dusk` is the day's challenge, the rest are categories. */
export const gradients = {
  adventurous: ['#c8402f', '#9c2f5c'],
  creative: ['#bf3a6b', '#8a3a9c'],
  dusk: ['#c8472f', '#a8386f', '#6b3fa0'],
  mindful: ['#9a4a72', '#5f4a9e'],
  reflective: ['#7a3b6c', '#46296b'],
  social: ['#b8500c', '#8f2f5e'],
};

/** The text color on every gradient, in both themes. */
export const gradientForeground = '#ffffff';

/** The corners of every large card, photo, and box. */
export const cardShape = {
  borderCurve: 'continuous',
  borderRadius: 28,
  overflow: 'hidden',
} satisfies ViewStyle;

/** Dims the screen behind a box, in both themes. */
export const scrim = '#1d1024a6';

// Syne's extrabold is too wide for long words on a phone. Phones use the nearest
// weight a family has, so the largest headings show its bold.
/** Built into the app by the `expo-font` plugin in app.json. */
export const fonts = {
  body: { medium: 'Figtree', regular: 'Figtree' },
  headings: { extrabold: 'Syne', semibold: 'Syne' },
} satisfies Fonts;

/** Syne's own digits hang below the line, so "30" reads like "3o". */
export const headingDigits = {
  fontVariant: ['lining-nums'],
} satisfies TextStyle;

/** Uses the phone's light or dark setting until the person picks one. */
export const followPhoneOnFirstLaunch = () => {
  const { actions, appOpenCount } = useStore.getState().application;
  if (appOpenCount === 0) actions.setThemePreference('system');
  actions.incrementAppOpenCount();
};
