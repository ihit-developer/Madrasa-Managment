import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CustomButton } from '@/components/forms/CustomButton';
import { feeReminderApi } from '@/services/feeReminderApi';
import { ApiError } from '@/services/api';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';

export default function TeacherFeeRemindersScreen() {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['teacher', 'fee-reminders', 'dashboard'],
    queryFn: feeReminderApi.getDashboard,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 15_000,
  });

  const sendMutation = useMutation({
    mutationFn: (invoiceId: string) => feeReminderApi.send(invoiceId),
    onSuccess: (res) => {
      setMessage(res.message);
      setErrorMsg(null);
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'fee-reminders', 'dashboard'] });
    },
    onError: (err) => setErrorMsg((err as ApiError).message || 'Failed to send reminder.'),
  });

  const dash = data?.data;

  return (
    <ScreenContainer padded={false}>
      <CustomHeader
        title="Fee Reminders"
        subtitle="Live unpaid invoice updates · In-app alerts"
        showBack
        onBackPress={() => router.back()}
      />

      <View style={styles.summaryRow}>
        <View style={styles.sumCard}>
          <Text style={styles.sumLabel}>Overdue</Text>
          <Text style={[styles.sumVal, { color: colors.error }]}>{dash?.counts.overdueCount ?? 0}</Text>
        </View>
        <View style={styles.sumCard}>
          <Text style={styles.sumLabel}>Upcoming</Text>
          <Text style={[styles.sumVal, { color: colors.warning }]}>{dash?.counts.upcomingCount ?? 0}</Text>
        </View>
        <View style={styles.sumCard}>
          <Text style={styles.sumLabel}>Sent</Text>
          <Text style={[styles.sumVal, { color: colors.success }]}>{dash?.counts.remindersSent ?? 0}</Text>
        </View>
      </View>

      {message ? (
        <View style={styles.pad}>
          <Text style={styles.success}>{message}</Text>
        </View>
      ) : null}
      {errorMsg ? (
        <View style={styles.pad}>
          <ErrorMessage message={errorMsg} />
        </View>
      ) : null}

      {isLoading ? (
        <LoadingIndicator message="Loading pending fees..." />
      ) : error ? (
        <View style={styles.pad}>
          <ErrorMessage message="Failed to load fee reminders." />
        </View>
      ) : (
        <FlatList
          data={dash?.unpaidInvoices ?? []}
          keyExtractor={(item) => item._id}
          refreshing={isRefetching}
          onRefresh={() => {
            void refetch();
          }}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              title="No pending or overdue fees"
              description="All invoiced fees are paid. Generate this month’s invoices in Tuition Fee Setup to include newly added students."
            />
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.studentName}</Text>
                  <Text style={styles.meta}>
                    {item.invoiceNumber} • {item.billingPeriod}
                  </Text>
                </View>
                <StatusBadge label={`Rs. ${item.balanceAmount}`} variant="warning" />
              </View>
              <View style={styles.actions}>
                <CustomButton
                  title="Send Reminder"
                  fullWidth={false}
                  loading={sendMutation.isPending}
                  style={{ height: 36 }}
                  onPress={() => sendMutation.mutate(item._id)}
                />
              </View>
            </View>
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  summaryRow: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  sumCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sumLabel: { ...typography.caption, color: colors.textSecondary },
  sumVal: { ...typography.h3, color: colors.primaryDark, marginTop: 2 },
  pad: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  success: { ...typography.bodySmall, color: colors.success, fontWeight: '600' },
  list: { padding: spacing.lg, gap: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { ...typography.h3, color: colors.textPrimary },
  meta: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: spacing.sm },
});
