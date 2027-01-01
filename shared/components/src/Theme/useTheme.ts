import { useStore } from '@shared/store';
import { borderRadius, spacing } from '@shared/utils';
import { getColors } from './configureTheme';

export const useTheme = () => {
  const { theme } = useStore((state) => state.application);

  return {
    borderRadius,
    colors: getColors(theme),
    spacing,
    theme,
  };
};
