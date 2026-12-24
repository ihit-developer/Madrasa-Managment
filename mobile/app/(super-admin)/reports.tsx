import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { StatusBadge } from '@/components/common/StatusBadge';
import { superAdminApi } from '@/services/superAdminApi';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';
import { goBackOrReplace } from '@/utils/navigation';

export default function ReportsScreen() {
  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['super-admin', 'reports'],
    queryFn: superAdminApi.getReports,
  });

  const reports = data?.data.reports ?? [];

  return (
    <ScreenContainer padded={false}>
      <CustomHeader title="Reports Center" subtitle="Read-Only Catalog" showBack onBackPress={() => goBackOrReplace('/(super-admin)')} />
      {isLoading ? (
        <LoadingIndicator message="Loading reports..." />
      ) : error ? (
        <View style={styles.pad}>
          <ErrorMessage message="Failed to load reports catalog." />
        </View>
      ) : (
        <FlatList
          data={reports}
          keyExtractor={(item) => item.id}
          refreshing={isRefetching}
          onRefresh={() => {
            void refetch();
          }}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.title}>{item.title}</Text>
              <StatusBadge
                label={item.available ? 'Data Ready' : 'Upcoming Module'}
                variant={item.available ? 'success' : 'warning'}
              />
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...shadows.sm,
  },
  title: { ...typography.body, fontWeight: '600', color: colors.textPrimary, flex: 1, marginRight: spacing.sm },
});
