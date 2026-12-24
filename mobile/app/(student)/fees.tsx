import React, { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, CreditCard, Receipt, RotateCcw } from 'lucide-react-native';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CalendarDatePicker } from '@/components/forms/CalendarDatePicker';
import { studentApi } from '@/services/studentApi';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';

export default function StudentFeesScreen() {
  const [selectedDate, setSelectedDate] = useState<string>('');

  const feesQuery = useQuery({
    queryKey: ['student', 'fees'],
    queryFn: async () => (await studentApi.getFees()).data ?? null,
  });

  const paymentsQuery = useQuery({
    queryKey: ['student', 'payments'],
    queryFn: async () => (await studentApi.getPayments()).data ?? null,
  });

  const isLoading = feesQuery.isLoading || paymentsQuery.isLoading;
  const isRefetching = feesQuery.isRefetching || paymentsQuery.isRefetching;

  const onRefresh = () => {
    void feesQuery.refetch();
    void paymentsQuery.refetch();
  };

  const fees = feesQuery.data;
  const payments = paymentsQuery.data?.payments ?? [];

  const filteredPayments = useMemo(() => {
    if (!selectedDate) return payments;
    return payments.filter(
      (p) => new Date(p.paymentDate).toISOString().slice(0, 10) === selectedDate,
    );
  }, [payments, selectedDate]);

  return (
    <ScreenContainer padded={false}>
      <CustomHeader title="My Fees & Payments" showBack />
      {isLoading ? (
        <LoadingIndicator />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={onRefresh} />}
        >
          {/* Summary Cards */}
          <View style={styles.summaryGrid}>
            <View style={[styles.summaryCard, { backgroundColor: colors.primaryDark }]}>
              <Text style={styles.summaryLabelLight}>Current Month Fee</Text>
              <Text style={styles.summaryValueLight}>
                Rs. {(fees?.currentMonthFee ?? 0).toLocaleString()}
              </Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Total Paid</Text>
              <Text style={[styles.summaryValue, { color: colors.success }]}>
                Rs. {(fees?.totalPaid ?? 0).toLocaleString()}
              </Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Outstanding</Text>
              <Text
                style={[
                  styles.summaryValue,
                  { color: (fees?.outstandingBalance ?? 0) > 0 ? colors.error : colors.success },
                ]}
              >
                Rs. {(fees?.outstandingBalance ?? 0).toLocaleString()}
              </Text>
            </View>
          </View>

          {/* Invoices Section */}
          <Text style={styles.sectionTitle}>Tuition Fee Invoices</Text>
          {!fees?.invoices?.length ? (
            <EmptyState
              icon={<Receipt size={28} color={colors.primary} />}
              title="No Invoices Found"
              description="Your monthly tuition fee invoices will appear here."
            />
          ) : (
            fees.invoices.map((inv) => {
              const badgeStatus =
                inv.status === 'paid'
                  ? 'paid'
                  : inv.status === 'partial'
                    ? 'partial'
                    : inv.status === 'overdue'
                      ? 'overdue'
                      : 'unpaid';
              return (
                <View key={inv._id} style={styles.card}>
                  <View style={styles.cardHeader}>
                    <View>
                      <Text style={styles.cardTitle}>{inv.billingPeriod}</Text>
                      <Text style={styles.cardSub}>Invoice #{inv.invoiceNumber}</Text>
                    </View>
                    <StatusBadge status={badgeStatus} />
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.metaLabel}>Total Fee</Text>
                    <Text style={styles.metaVal}>Rs. {inv.totalAmount.toLocaleString()}</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.metaLabel}>Paid</Text>
                    <Text style={[styles.metaVal, { color: colors.success }]}>
                      Rs. {inv.paidAmount.toLocaleString()}
                    </Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.metaLabel}>Balance</Text>
                    <Text
                      style={[
                        styles.metaVal,
                        { color: inv.balanceAmount > 0 ? colors.error : colors.textPrimary },
                      ]}
                    >
                      Rs. {inv.balanceAmount.toLocaleString()}
                    </Text>
                  </View>
                  <Text style={styles.dueText}>
                    Due: {new Date(inv.dueDate).toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </Text>
                </View>
              );
            })
          )}

          {/* Payment History Section */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.md }}>
            <Text style={styles.sectionTitle}>Payment History</Text>
            {selectedDate ? (
              <TouchableOpacity onPress={() => setSelectedDate('')}>
                <Text style={{ ...typography.caption, color: colors.primary, fontWeight: '700' }}>
                  Show All
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
          <CalendarDatePicker
            value={selectedDate || new Date().toISOString().slice(0, 10)}
            onChange={(iso) => setSelectedDate(iso)}
          />
          {!filteredPayments.length ? (
            <EmptyState
              icon={<CreditCard size={28} color={colors.primary} />}
              title={selectedDate ? 'No Payments on Selected Date' : 'No Payments Yet'}
              description={
                selectedDate
                  ? 'No fee payments were recorded on this date.'
                  : 'Your recorded fee payments and receipts will appear here.'
              }
            />
          ) : (
            filteredPayments.map((p) => {
              const isReversed = p.status === 'reversed';
              return (
                <View
                  key={p._id}
                  style={[styles.card, isReversed && styles.reversedCard]}
                >
                  <View style={styles.cardHeader}>
                    <View style={styles.iconRow}>
                      {isReversed ? (
                        <RotateCcw size={18} color={colors.error} />
                      ) : (
                        <CheckCircle2 size={18} color={colors.success} />
                      )}
                      <View>
                        <Text style={styles.cardTitle}>
                          Rs. {p.amount.toLocaleString()}
                        </Text>
                        <Text style={styles.cardSub}>
                          Receipt #{p.receiptNumber} · {p.paymentMethod.replace('_', ' ').toUpperCase()}
                        </Text>
                      </View>
                    </View>
                    <StatusBadge status={isReversed ? 'error' : 'paid'} label={isReversed ? 'Reversed' : 'Paid'} />
                  </View>
                  <Text style={styles.dueText}>
                    Date:{' '}
                    {new Date(p.paymentDate).toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </Text>
                  {isReversed && p.remarks ? (
                    <View style={styles.reasonBox}>
                      <AlertCircle size={14} color={colors.error} />
                      <Text style={styles.reasonText}>{p.remarks}</Text>
                    </View>
                  ) : null}
                </View>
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
  summaryGrid: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.sm },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  summaryLabelLight: { ...typography.caption, color: colors.primaryLight },
  summaryValueLight: { ...typography.h3, color: colors.textInverse, marginTop: 4 },
  summaryLabel: { ...typography.caption, color: colors.textSecondary },
  summaryValue: { ...typography.h3, color: colors.textPrimary, marginTop: 4 },
  sectionTitle: { ...typography.h3, color: colors.textPrimary, marginTop: spacing.xs },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
    ...shadows.sm,
  },
  reversedCard: {
    borderColor: colors.error,
    backgroundColor: '#FEF2F2',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  iconRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cardTitle: { ...typography.body, fontWeight: '700', color: colors.textPrimary },
  cardSub: { ...typography.caption, color: colors.textSecondary },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 2 },
  metaLabel: { ...typography.bodySmall, color: colors.textSecondary },
  metaVal: { ...typography.bodySmall, fontWeight: '600', color: colors.textPrimary },
  dueText: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  reasonBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: '#FEE2E2',
    padding: spacing.sm,
    borderRadius: radius.md,
    marginTop: 4,
  },
  reasonText: { ...typography.caption, color: colors.error, fontWeight: '600', flex: 1 },
});
