import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useAuthStore } from '@/store/authStore';

export interface WelcomeHeaderProps {
  subtitle?: string;
}

export const WelcomeHeader: React.FC<WelcomeHeaderProps> = ({ subtitle }) => {
  const user = useAuthStore((s) => s.user);
  const roleLabel =
    user?.role === 'super_admin'
      ? 'Super Admin'
      : user?.role === 'teacher'
        ? 'Teacher'
        : 'Student';

  return (
    <View style={styles.container}>
      <Text style={styles.greeting}>Assalamu Alaikum,</Text>
      <Text style={styles.name} numberOfLines={1}>
        {user?.name ?? roleLabel}
      </Text>
      <View style={styles.metaRow}>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>{roleLabel}</Text>
        </View>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  greeting: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  name: {
    ...typography.h2,
    color: colors.textPrimary,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  roleBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  roleText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: '600',
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    flexShrink: 1,
  },
});
