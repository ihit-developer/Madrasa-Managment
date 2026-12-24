import { colors as baseColors } from '@/constants/colors';

export const colors = {
  ...baseColors,
  glassSurface: 'rgba(255, 255, 255, 0.85)',
  glassBorder: 'rgba(22, 101, 52, 0.14)',
  glassHighlight: 'rgba(220, 252, 231, 0.55)',
} as const;
