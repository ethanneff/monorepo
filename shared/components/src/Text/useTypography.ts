import { assertNever } from '@shared/utils';
import { type TextStyle } from 'react-native';
import { letterSpacing, textSize, type Variant } from '../Text/utilities';
import { getFont } from '../Theme/fonts';
import { useTheme } from '../Theme/useTheme';

export const useTypography = (variant: Variant): TextStyle => {
  const { colors, spacing } = useTheme();
  switch (variant) {
    case 'blockquote': {
      return {
        borderLeftColor: colors.border,
        borderLeftWidth: 2,
        color: colors.mutedForeground,
        paddingLeft: spacing.$16,
        ...textSize.md,
        ...getFont('body', 'regular'),
        ...letterSpacing.normal,
      };
    }
    case 'code': {
      return {
        backgroundColor: colors.muted,
        ...textSize.sm,
        ...getFont('code', 'semibold'),
        ...letterSpacing.normal,
      };
    }
    case 'h1': {
      return {
        ...textSize['4xl'],
        ...getFont('headings', 'extrabold'),
        ...letterSpacing.tight,
      };
    }
    case 'h2': {
      return {
        ...textSize['3xl'],
        ...getFont('headings', 'semibold'),
        ...letterSpacing.tight,
        borderBottomColor: colors.border,
        borderBottomWidth: 1.5,
        paddingBottom: spacing.$4,
      };
    }
    case 'h3': {
      return {
        ...textSize['2xl'],
        ...getFont('headings', 'semibold'),
        ...letterSpacing.tight,
      };
    }
    case 'h4': {
      return {
        ...textSize.xl,
        ...getFont('headings', 'semibold'),
        ...letterSpacing.tight,
      };
    }
    case 'large': {
      return {
        ...textSize.lg,
        ...getFont('body', 'regular'),
        ...letterSpacing.normal,
      };
    }
    case 'lead': {
      return {
        color: colors.mutedForeground,
        ...textSize.xl,
        ...getFont('body', 'regular'),
        ...letterSpacing.normal,
      };
    }
    case 'muted': {
      return {
        color: colors.mutedForeground,
        ...textSize.sm,
        ...getFont('body', 'regular'),
        ...letterSpacing.normal,
      };
    }
    case 'p': {
      return {
        ...textSize.md,
        ...getFont('body', 'regular'),
        ...letterSpacing.normal,
      };
    }
    case 'small': {
      return {
        ...textSize.sm,
        ...getFont('body', 'medium'),
        ...letterSpacing.normal,
      };
    }
    case 'xsmall': {
      return {
        color: colors.mutedForeground,
        ...textSize.xs,
        ...getFont('body', 'regular'),
        ...letterSpacing.normal,
      };
    }
    default: {
      return assertNever(variant);
    }
  }
};
