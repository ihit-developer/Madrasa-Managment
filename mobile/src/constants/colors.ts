export const colors = {
  primary: '#166534',
  primaryDark: '#14532D',
  primaryLight: '#DCFCE7',
  secondary: '#D4AF37',
  secondaryLight: '#FEF9C3',
  background: '#F8FAF7',
  surface: '#FFFFFF',
  textPrimary: '#17231B',
  textSecondary: '#6B7280',
  textInverse: '#FFFFFF',
  border: '#E5E7EB',
  success: '#16A34A',
  successLight: '#DCFCE7',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  error: '#DC2626',
  errorLight: '#FEE2E2',
  overlay: 'rgba(20, 83, 45, 0.08)',
} as const;

export type ColorToken = keyof typeof colors;
