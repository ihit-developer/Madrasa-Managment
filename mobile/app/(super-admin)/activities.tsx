import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { StatusBadge } from '@/components/common/StatusBadge';
import { superAdminApi } from '@/services/superAdminApi';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';
import { goBackOrReplace } from '@/utils/navigation';

export default function ActivitiesScreen() {
  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['super-admin', 'activities'],
    queryFn: superAdminApi.getActivities,
  });

  const activities = data?.data.activities ?? [];

  return (
    <ScreenContainer padded={false}>
      <CustomHeader title="Activity Logs" subtitle="Read-Only Audit Trail" showBack onBackPress={() => goBackOrReplace('/(super-admin)')} />
      {isLoading ? (
        <LoadingIndicator message="Loading audit logs..." />
      ) : error ? (
        <View style={styles.pad}>
          <ErrorMessage message="Failed to load activity logs." />
        </View>
      ) : (
        <FlatList
          data={activities}
          keyExtractor={(item) => item._id}
          refreshing={isRefetching}
          onRefresh={() => {
            void refetch();
          }}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              title="No activity recorded yet"
              description="System and teacher actions will appear here automatically."
            />
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.row}>
                <StatusBadge label={item.action} variant="neutral" />
                <Text style={styles.time}>{new Date(item.createdAt).toLocaleString()}</Text>
              </View>
              <Text style={styles.desc}>{item.description}</Text>
              <Text style={styles.actor}>
                By {item.actorName} ({item.actorRole})
              </Text>
            </View>
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  pad: { padding: spacing.lg },
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing['3xl'] },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xs },
  time: { ...typography.caption, color: colors.textSecondary },
  desc: { ...typography.bodySmall, color: colors.textPrimary, marginTop: spacing.xs },
  actor: { ...typography.caption, color: colors.textSecondary, marginTop: spacing.xs },
});
