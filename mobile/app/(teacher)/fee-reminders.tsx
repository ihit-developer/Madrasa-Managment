import { useState } from 'react';
import { FlatList, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageCircle } from 'lucide-react-native';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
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

  const stats = [
    { label: 'Overdue', value: dash?.counts.overdueCount ?? 0, color: colors.error },
    { label: 'Upcoming', value: dash?.counts.upcomingCount ?? 0, color: colors.warning },
    { label: 'Sent', value: dash?.counts.remindersSent ?? 0, color: colors.success },
  ];

  return (
    <ScreenContainer padded={false}>
      <CustomHeader
        title="Fee Reminders"
        subtitle="Live unpaid invoice updates · In-app alerts"
        showBack
        onBackPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />

      <View style={styles.summary}>
        {stats.map((stat) => (
          <View key={stat.label} style={styles.stat}>
            <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </View>
        ))}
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
                <View style={styles.avatar}>
                  <Text style={styles.initial}>{item.studentName.charAt(0).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.studentName}</Text>
                  <Text style={styles.meta}>{item.billingPeriod}</Text>
                  <Text style={styles.meta}>{item.invoiceNumber}</Text>
                </View>
                <View style={styles.due}>
                  <Text style={styles.meta}>Balance</Text>
                  <Text style={styles.amount}>Rs. {item.balanceAmount}</Text>
                </View>
              </View>
              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.whatsappBtn}
                  onPress={() => {
                    const msg = encodeURIComponent(
                      `Assalamu Alaikum,\nThis is a gentle fee reminder from Noor-ul-Islam Madrasa for *${item.studentName}*.\n\nBilling Period: ${item.billingPeriod}\nInvoice #: ${item.invoiceNumber}\nDue Amount: *Rs. ${item.balanceAmount.toLocaleString()}*\n\nJazakAllah Khair.`,
                    );
                    const rawPhone = ((item as { guardianPhone?: string }).guardianPhone || '').replace(/[^\d]/g, '');
                    const url = rawPhone
                      ? `https://wa.me/${rawPhone}?text=${msg}`
                      : `https://wa.me/?text=${msg}`;
                    void Linking.openURL(url);
                  }}
                >
                  <MessageCircle size={16} color="#FFFFFF" />
                  <Text style={styles.whatsappText}>WhatsApp</Text>
                </TouchableOpacity>
                <CustomButton
                  title="Send Reminder"
                  fullWidth={false}
                  loading={sendMutation.isPending}
                  style={{ flex: 1, height: 40 }}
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

const surface = {
  backgroundColor: colors.surface,
  borderRadius: radius.lg,
  borderWidth: StyleSheet.hairlineWidth,
  borderColor: colors.border,
  ...shadows.sm,
} as const;

const styles = StyleSheet.create({
  summary: {
    ...surface,
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    borderTopWidth: 4,
    borderTopColor: colors.primaryDark,
  },
  stat: { flex: 1, alignItems: 'center', paddingVertical: spacing.md },
  statValue: { ...typography.h2 },
  statLabel: { ...typography.caption, color: colors.textSecondary },
  pad: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  success: { ...typography.bodySmall, color: colors.success, fontWeight: '600' },
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing['3xl'] },
  card: { ...surface, padding: spacing.lg, borderLeftWidth: 4, borderLeftColor: colors.warning },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  avatar: {
    width: 38,
    height: 42,
    borderTopLeftRadius: 19,
    borderTopRightRadius: 19,
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: { ...typography.h3, color: colors.primaryDark },
  name: { ...typography.h3, color: colors.textPrimary },
  meta: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  due: { alignItems: 'flex-end' },
  amount: { ...typography.h3, color: colors.error, marginTop: 2 },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  whatsappBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#16A34A',
    height: 40,
    borderRadius: radius.md,
  },
  whatsappText: { ...typography.caption, color: '#FFFFFF', fontWeight: '700' },
});