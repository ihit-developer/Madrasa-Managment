import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Menu } from 'lucide-react-native';
import { colors } from '@/components/teacher-glass/theme';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';

export interface GlassScreenProps {
  children: React.ReactNode;
  scrollable?: boolean;
  padded?: boolean;
  style?: ViewStyle;
  contentContainerStyle?: ViewStyle;
}

export const GlassScreen: React.FC<GlassScreenProps> = ({
  children,
  scrollable = false,
  padded = true,
  style,
  contentContainerStyle,
}) => (
  <SafeAreaView style={[styles.safeArea, style]} edges={['top', 'left', 'right', 'bottom']}>
    {scrollable ? (
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[padded && styles.padded, contentContainerStyle]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    ) : (
      <View style={[styles.flex, padded && styles.padded, contentContainerStyle]}>{children}</View>
    )}
  </SafeAreaView>
);

export interface GlassHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBackPress?: () => void;
  onMenuPress?: () => void;
  rightAction?: React.ReactNode;
}

export const GlassHeader: React.FC<GlassHeaderProps> = ({
  title,
  subtitle,
  showBack = false,
  onBackPress,
  onMenuPress,
  rightAction,
}) => (
  <View style={styles.header}>
    <View style={styles.headerLeft}>
      {showBack ? (
        <TouchableOpacity onPress={onBackPress} style={styles.iconBtn} activeOpacity={0.75} hitSlop={8}>
          <ArrowLeft size={20} color={colors.primaryDark} />
        </TouchableOpacity>
      ) : onMenuPress ? (
        <TouchableOpacity onPress={onMenuPress} style={styles.iconBtn} activeOpacity={0.75} hitSlop={8}>
          <Menu size={20} color={colors.primaryDark} />
        </TouchableOpacity>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
    {rightAction ? <View>{rightAction}</View> : null}
  </View>
);

export interface GlassStatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  style?: ViewStyle;
}

export const GlassStatCard: React.FC<GlassStatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  style,
}) => (
  <View style={[styles.card, style]}>
    <View style={styles.cardHeader}>
      <Text style={styles.cardTitle}>{title}</Text>
      {icon ? <View style={styles.cardIcon}>{icon}</View> : null}
    </View>
    <Text style={styles.cardValue}>{value}</Text>
    {subtitle ? <Text style={styles.cardSubtitle}>{subtitle}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: { flex: 1 },
  padded: { paddingHorizontal: spacing.lg },
  header: {
    height: 60,
    backgroundColor: colors.glassSurface,
    borderBottomWidth: 1,
    borderBottomColor: colors.glassBorder,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.glassHighlight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  headerSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  card: {
    backgroundColor: colors.glassSurface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  cardTitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  cardIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardValue: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  cardSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
});
