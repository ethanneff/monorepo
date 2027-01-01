'use client';

import { DefaultTheme, type Theme } from '@react-navigation/native';
import { useTheme } from '@shared/components';

export const useNavigationTheme = (): Theme => {
  const {
    colors: { background, border, card, foreground, primary },
    theme,
  } = useTheme();
  return {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background,
      border,
      card,
      notification: primary,
      primary,
      text: foreground,
    },
    dark: theme === 'dark',
  };
};
