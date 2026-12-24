import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Bell, Menu } from 'lucide-react-native';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useAuthStore } from '@/store/authStore';

export interface DashboardAppBarProps {
  title: string;
  onMenuPress: () => void;
}

export const DashboardAppBar: React.FC<DashboardAppBarProps> = ({ title, onMenuPress }) => {
  const user = useAuthStore((s) => s.user);
  const initial = (user?.name ?? 'U').charAt(0).toUpperCase();

  return (
    <View style={styles.bar}>
      <TouchableOpacity
        onPress={onMenuPress}
        style={styles.menuBtn}
        activeOpacity={0.75}
        hitSlop={8}
      >
        <Menu size={20} color={colors.primaryDark} />
      </TouchableOpacity>

      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>

      <View style={styles.right}>
        <TouchableOpacity
          onPress={() => router.push('/profile')}
          style={styles.iconBtn}
          activeOpacity={0.75}
          hitSlop={8}
        >
          <Bell size={18} color={colors.textPrimary} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => router.push('/profile')}
          style={styles.avatarBtn}
          activeOpacity={0.8}
          hitSlop={8}
        >
          <Text style={styles.avatarText}>{initial}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    height: 60,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  menuBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
    flex: 1,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.primaryDark,
    borderWidth: 1.5,
    borderColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.textInverse,
  },
});
