import { Appearance } from 'react-native';
import { type Slice } from '../types/slice';

export type SliceApplication = State & { actions: Actions };

type State = {
  appOpenCount: number;
  /** The colors on screen. */
  theme: Theme;
  /** What the person chose. */
  themePreference: 'system' | Theme;
};

type Theme = 'dark' | 'light';

const initialState: State = {
  appOpenCount: 0,
  theme: 'light',
  themePreference: 'light',
};

type Actions = {
  incrementAppOpenCount: () => void;
  setTheme: (theme: State['theme']) => void;
  setThemePreference: (preference: State['themePreference']) => void;
  toggleTheme: () => void;
};

const resolveTheme = (preference: State['themePreference']): Theme => {
  if (preference !== 'system') return preference;
  return Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
};

export const sliceApplication: Slice<SliceApplication> = (
  set,
): SliceApplication => ({
  ...initialState,
  actions: {
    incrementAppOpenCount: () => {
      set((state) => {
        state.application.appOpenCount += 1;
      });
    },
    setTheme: (theme) => {
      set((state) => {
        state.application.theme = theme;
        state.application.themePreference = theme;
      });
    },
    setThemePreference: (preference) => {
      set((state) => {
        state.application.theme = resolveTheme(preference);
        state.application.themePreference = preference;
      });
    },
    toggleTheme: () => {
      set((state) => {
        const theme = state.application.theme === 'dark' ? 'light' : 'dark';
        state.application.theme = theme;
        state.application.themePreference = theme;
      });
    },
  },
});
