import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { fontSizes, fontWeights, typography } from '@/constants/typography';

export const shadows = {
  sm: {
    shadowColor: '#14532D',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: '#14532D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.09,
    shadowRadius: 8,
    elevation: 4,
  },
} as const;

export const theme = {
  colors,
  spacing,
  radius,
  fontSizes,
  fontWeights,
  typography,
  shadows,
} as const;

export type AppTheme = typeof theme;
