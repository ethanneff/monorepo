import { type Theme } from '@react-navigation/native';
import { useNavigationTheme } from '@shared/features';
import { fonts } from '@/theme';

/** Navigation titles and tabs in Oddquest's colors and type. */
export const useStretchTheme = (): Theme => ({
  ...useNavigationTheme(),
  fonts: {
    bold: { fontFamily: fonts.headings.semibold, fontWeight: '600' },
    heavy: { fontFamily: fonts.headings.extrabold, fontWeight: '700' },
    medium: { fontFamily: fonts.body.medium, fontWeight: '500' },
    regular: { fontFamily: fonts.body.regular, fontWeight: '400' },
  },
});
