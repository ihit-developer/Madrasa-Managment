import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { CustomButton } from '@/components/forms/CustomButton';
import { useAuthStore } from '@/store/authStore';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <ScreenContainer padded={false} scrollable>
      <CustomHeader title="Account Profile" showBack onBackPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <View style={styles.content}>
        <View style={styles.card}>
          <Text style={styles.name}>{user?.name ?? 'User'}</Text>
          <Text style={styles.username}>@{user?.username}</Text>
          <View style={styles.badgeRow}>
            <StatusBadge label={user?.role ?? 'unknown'} variant="neutral" />
            <StatusBadge
              label={user?.status ?? 'unknown'}
              variant={user?.status === 'active' ? 'success' : 'error'}
            />
          </View>
          {user?.email ? <Text style={styles.meta}>Email: {user.email}</Text> : null}
          {user?.phone ? <Text style={styles.meta}>Phone: {user.phone}</Text> : null}
        </View>
        <CustomButton
          title="Change Password"
          variant="outline"
          onPress={() => router.push('/change-password')}
        />
        <CustomButton title="Sign Out" onPress={handleLogout} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  name: { ...typography.h2, color: colors.textPrimary },
  username: { ...typography.bodySmall, color: colors.textSecondary, marginTop: 2 },
  badgeRow: { flexDirection: 'row', gap: spacing.sm, marginVertical: spacing.md },
  meta: { ...typography.bodySmall, color: colors.textPrimary, marginTop: spacing.xs },
});
