import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';

interface PasswordStrengthMeterProps {
  password: string;
}

export const getPasswordStrength = (password: string): {
  level: 'Weak' | 'Good' | 'Strong';
  score: 1 | 2 | 3;
  color: string;
} => {
  if (!password || password.length < 8) {
    return { level: 'Weak', score: 1, color: colors.error };
  }
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  const checks = [hasLower, hasUpper, hasNumber, hasSymbol].filter(Boolean).length;

  if (password.length >= 10 && checks >= 3) {
    return { level: 'Strong', score: 3, color: colors.success };
  }
  if (checks >= 2) {
    return { level: 'Good', score: 2, color: colors.warning };
  }
  return { level: 'Weak', score: 1, color: colors.error };
};

export const PasswordStrengthMeter: React.FC<PasswordStrengthMeterProps> = ({ password }) => {
  if (!password) return null;
  const { level, score, color } = getPasswordStrength(password);

  return (
    <View style={styles.container}>
      <View style={styles.barsRow}>
        {[1, 2, 3].map((step) => (
          <View
            key={step}
            style={[
              styles.bar,
              { backgroundColor: step <= score ? color : colors.border },
            ]}
          />
        ))}
      </View>
      <View style={styles.labelRow}>
        <Text style={[styles.levelText, { color }]}>Password: {level}</Text>
        <Text style={styles.hintText}>8+ chars, letters, numbers & symbols</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: -spacing.xs,
    marginBottom: spacing.md,
    gap: 4,
  },
  barsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  bar: {
    flex: 1,
    height: 4,
    borderRadius: radius.full,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  levelText: {
    ...typography.caption,
    fontWeight: '700',
  },
  hintText: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 11,
  },
});
