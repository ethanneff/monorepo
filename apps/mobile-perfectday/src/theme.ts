import { type Fonts } from '@shared/components';
import { useStore } from '@shared/store';
import { type ColorName, type Theme } from '@shared/utils';

const light = {
  accent: '#107565',
  accentForeground: '#ffffff',
  background: '#cde9f8',
  border: '#dbe5ee',
  card: '#ffffff',
  cardForeground: '#1e2a4a',
  chart1: '#c2541b',
  chart2: '#ffd766',
  chart3: '#fff3cf',
  destructive: '#b3261e',
  foreground: '#1e2a4a',
  input: '#5f7397',
  muted: '#d9e0ea',
  mutedForeground: '#55607a',
  popover: '#ffffff',
  popoverForeground: '#1e2a4a',
  primary: '#ffc83d',
  primaryForeground: '#1e2a4a',
  ring: '#1e2a4a',
  secondary: '#eef5fa',
  secondaryForeground: '#1e2a4a',
} satisfies Partial<Record<ColorName, string>>;

/** Quiet enough for a dark bedroom, with the same yellow for what comes next. */
const dark: typeof light = {
  accent: '#5fcdb4',
  accentForeground: '#141b2e',
  background: '#141b2e',
  border: '#33405f',
  card: '#1d2740',
  cardForeground: '#eaf0fb',
  chart1: '#ff9d6b',
  chart2: '#4a3b12',
  chart3: '#3d3620',
  destructive: '#ff9a8f',
  foreground: '#eaf0fb',
  input: '#8fa0c2',
  muted: '#232c42',
  mutedForeground: '#b4c0d8',
  popover: '#1d2740',
  popoverForeground: '#eaf0fb',
  primary: '#ffc83d',
  primaryForeground: '#1e2a4a',
  ring: '#eaf0fb',
  secondary: '#27334f',
  secondaryForeground: '#eaf0fb',
};

export const palette: Record<Theme, typeof light> = { dark, light };

/** The app has no switch of its own, so it always does what the phone does. */
export const followPhone = (): void => {
  const { actions, themePreference } = useStore.getState().application;

  if (themePreference !== 'system') {
    actions.setThemePreference('system');
  }
};

/** Built into the app by the `expo-font` plugin in app.json. */
export const fonts = {
  body: {
    medium: 'Figtree',
    regular: 'Figtree',
    semibold: 'Figtree',
  },
  headings: { bold: 'Gabarito' },
} satisfies Fonts;

/** How round things are: what someone types in, a box, and a button. */
export const radius = { box: 20, field: 14, round: 28 };

/** Room at the sides of every page. */
export const SIDE = 24;
