import { type Fonts } from '@shared/components';
import { type ColorName, type Theme } from '@shared/utils';

const colors = {
  accent: '#13806f',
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

/** The app looks the same by day and by night. */
export const palette: Record<Theme, typeof colors> = {
  dark: colors,
  light: colors,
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

/** Room at the sides of every page. */
export const SIDE = 24;
