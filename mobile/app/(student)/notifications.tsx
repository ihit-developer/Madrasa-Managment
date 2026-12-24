import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react-native';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { EmptyState } from '@/components/common/EmptyState';
import { studentApi } from '@/services/studentApi';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';

export default function StudentNotificationsScreen() {
  const queryClient = useQueryClient();

  const notificationsQuery = useQuery({
    queryKey: ['student', 'notifications'],
    queryFn: async () => (await studentApi.getNotifications()).data ?? null,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => studentApi.markNotificationRead(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['student', 'notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['student', 'overview'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => studentApi.markAllNotificationsRead(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['student', 'notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['student', 'overview'] });
    },
  });

  const notifications = notificationsQuery.data?.notifications ?? [];
  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;

  return (
    <ScreenContainer padded={false}>
      <CustomHeader title="Notifications & Reminders" showBack />
      {notificationsQuery.isLoading ? (
        <LoadingIndicator />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={notificationsQuery.isRefetching}
              onRefresh={() => void notificationsQuery.refetch()}
            />
          }
        >
          {unreadCount > 0 ? (
            <TouchableOpacity
              style={styles.markAllBtn}
              onPress={() => markAllMutation.mutate()}
              disabled={markAllMutation.isPending}
            >
              <CheckCheck size={16} color={colors.primaryDark} />
              <Text style={styles.markAllText}>
                Mark all as read ({unreadCount})
              </Text>
            </TouchableOpacity>
          ) : null}

          {!notifications.length ? (
            <EmptyState
              icon={<Bell size={28} color={colors.primary} />}
              title="No Notifications"
              description="Fee reminders and important updates from your Madrasa will appear here."
            />
          ) : (
            notifications.map((n) => {
              const isUnread = !n.isRead && !n.readAt;
              return (
                <TouchableOpacity
                  key={n._id}
                  style={[styles.card, isUnread && styles.unreadCard]}
                  onPress={() => {
                    if (isUnread) markReadMutation.mutate(n._id);
                  }}
                  activeOpacity={0.8}
                >
                  <View style={styles.cardHeader}>
                    <Text style={styles.title}>{n.title}</Text>
                    {isUnread ? <View style={styles.dot} /> : null}
                  </View>
                  <Text style={styles.message}>{n.message}</Text>
                  <Text style={styles.time}>
                    {new Date(n.createdAt).toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </Text>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxxl },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: spacing.xs,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  markAllText: { ...typography.caption, color: colors.primaryDark, fontWeight: '700' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
    ...shadows.sm,
  },
  unreadCard: {
    borderColor: colors.primary,
    backgroundColor: '#F0FDF4',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { ...typography.body, fontWeight: '700', color: colors.textPrimary, flex: 1 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  message: { ...typography.bodySmall, color: colors.textSecondary },
  time: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
});
