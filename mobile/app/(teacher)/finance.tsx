import { useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CustomInput } from '@/components/forms/CustomInput';
import { CustomButton } from '@/components/forms/CustomButton';
import { financeApi } from '@/services/financeApi';
import { ApiError } from '@/services/api';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';

export default function TeacherFinanceScreen() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'expenses' | 'donations'>('expenses');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Electricity');
  const [amount, setAmount] = useState('');
  const [donorName, setDonorName] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const overviewQuery = useQuery({
    queryKey: ['teacher', 'finance', 'overview'],
    queryFn: financeApi.getOverview,
  });

  const expensesQuery = useQuery({
    queryKey: ['teacher', 'expenses'],
    queryFn: financeApi.listExpenses,
  });

  const donationsQuery = useQuery({
    queryKey: ['teacher', 'donations'],
    queryFn: financeApi.listDonations,
  });

  const expenseMutation = useMutation({
    mutationFn: financeApi.createExpense,
    onSuccess: (res) => {
      setMessage(res.message);
      setFormError(null);
      setTitle('');
      setAmount('');
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'expenses'] });
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'finance', 'overview'] });
    },
    onError: (err) => setFormError((err as ApiError).message || 'Failed to record expense.'),
  });

  const donationMutation = useMutation({
    mutationFn: financeApi.createDonation,
    onSuccess: (res) => {
      setMessage(res.message);
      setFormError(null);
      setDonorName('');
      setAmount('');
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'donations'] });
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'finance', 'overview'] });
    },
    onError: (err) => setFormError((err as ApiError).message || 'Failed to record donation.'),
  });

  const handleSubmit = () => {
    setMessage(null);
    setFormError(null);
    const amt = Number(amount);
    if (Number.isNaN(amt) || amt <= 0) {
      setFormError('Enter a valid positive amount.');
      return;
    }
    if (tab === 'expenses') {
      if (!title.trim()) {
        setFormError('Expense title is required.');
        return;
      }
      expenseMutation.mutate({ title: title.trim(), category: category.trim() || 'Other', amount: amt });
    } else {
      donationMutation.mutate({
        category: category.trim() || 'General Donation',
        donorName: isAnonymous ? undefined : donorName.trim() || undefined,
        isAnonymous,
        restrictedPurpose: category.toLowerCase().includes('zakat'),
        amount: amt,
      });
    }
  };

  const ov = overviewQuery.data?.data;

  return (
    <ScreenContainer padded={false}>
      <CustomHeader title="Expenses & Donations" subtitle="Cash Movement (PKR)" showBack onBackPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />

      <View style={styles.summaryRow}>
        <View style={styles.sumCard}>
          <Text style={styles.sumLabel}>Donations</Text>
          <Text style={[styles.sumVal, { color: colors.success }]}>Rs. {ov?.totalDonations ?? 0}</Text>
        </View>
        <View style={styles.sumCard}>
          <Text style={styles.sumLabel}>Expenses</Text>
          <Text style={[styles.sumVal, { color: colors.error }]}>Rs. {ov?.totalExpenses ?? 0}</Text>
        </View>
        <View style={styles.sumCard}>
          <Text style={styles.sumLabel}>Net Cash</Text>
          <Text style={styles.sumVal}>Rs. {ov?.netCashMovement ?? 0}</Text>
        </View>
      </View>

      <View style={styles.formCard}>
        <View style={styles.tabRow}>
          {(['expenses', 'donations'] as const).map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => {
                setTab(t);
                setCategory(t === 'expenses' ? 'Electricity' : 'General Donation');
              }}
              style={[styles.tabBtn, tab === t && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
                {t === 'expenses' ? 'Record Expense' : 'Record Donation'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {formError ? <ErrorMessage message={formError} /> : null}
        {message ? <Text style={styles.success}>{message}</Text> : null}

        {tab === 'expenses' ? (
          <CustomInput placeholder="Expense Title" value={title} onChangeText={setTitle} />
        ) : (
          <>
            <CustomInput
              placeholder="Donor Name (optional)"
              value={donorName}
              onChangeText={setDonorName}
              editable={!isAnonymous}
            />
            <TouchableOpacity onPress={() => setIsAnonymous((v) => !v)} style={styles.anonBtn}>
              <Text style={styles.anonText}>{isAnonymous ? '✓ Anonymous Donation' : 'Mark as Anonymous'}</Text>
            </TouchableOpacity>
          </>
        )}

        <View style={styles.rowInputs}>
          <View style={{ flex: 1 }}>
            <CustomInput placeholder="Category" value={category} onChangeText={setCategory} />
          </View>
          <View style={{ flex: 1 }}>
            <CustomInput placeholder="Amount (PKR)" keyboardType="numeric" value={amount} onChangeText={setAmount} />
          </View>
        </View>

        <CustomButton
          title={tab === 'expenses' ? 'Save Expense' : 'Save Donation'}
          loading={expenseMutation.isPending || donationMutation.isPending}
          onPress={handleSubmit}
        />
      </View>

      {expensesQuery.isLoading || donationsQuery.isLoading ? (
        <LoadingIndicator message="Loading records..." />
      ) : tab === 'expenses' ? (
        <FlatList
          data={expensesQuery.data?.data.expenses ?? []}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<EmptyState title="No expenses recorded" />}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.name}>{item.title}</Text>
                <StatusBadge label={`Rs. ${item.amount}`} variant="error" />
              </View>
              <Text style={styles.meta}>
                {item.referenceNumber} • {item.category}
              </Text>
            </View>
          )}
        />
      ) : (
        <FlatList
          data={donationsQuery.data?.data.donations ?? []}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<EmptyState title="No donations recorded" />}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.name}>{item.isAnonymous ? 'Anonymous' : item.donorName || 'Donor'}</Text>
                <StatusBadge label={`Rs. ${item.amount}`} variant="success" />
              </View>
              <Text style={styles.meta}>
                {item.referenceNumber} • {item.category}
                {item.restrictedPurpose ? ' • Restricted' : ''}
              </Text>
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
  sumVal: { ...typography.bodySmall, fontWeight: '700', color: colors.primaryDark, marginTop: 2 },
  formCard: {
    margin: spacing.lg,
    marginBottom: 0,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  tabRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  tabTextActive: { color: colors.textInverse },
  anonBtn: { marginBottom: spacing.sm },
  anonText: { ...typography.caption, color: colors.primary, fontWeight: '600' },
  rowInputs: { flexDirection: 'row', gap: spacing.sm },
  success: { ...typography.bodySmall, color: colors.success, fontWeight: '600', marginBottom: spacing.xs },
  list: { padding: spacing.lg, gap: spacing.sm },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { ...typography.body, fontWeight: '600', color: colors.textPrimary },
  meta: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
});
