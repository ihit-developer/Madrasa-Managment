import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CustomInput } from '@/components/forms/CustomInput';
import { CustomButton } from '@/components/forms/CustomButton';
import { subscriptionApi } from '@/services/subscriptionApi';
import { ApiError } from '@/services/api';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';
import { goBackOrReplace } from '@/utils/navigation';

export default function SuperAdminSubscriptionsScreen() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [monthlyPrice, setMonthlyPrice] = useState('');
  const [yearlyPrice, setYearlyPrice] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['super-admin', 'subscriptions'],
    queryFn: subscriptionApi.getDashboard,
  });

  const createMutation = useMutation({
    mutationFn: subscriptionApi.createPlan,
    onSuccess: (res) => {
      setMessage(res.message);
      setFormError(null);
      setName('');
      setCode('');
      setMonthlyPrice('');
      setYearlyPrice('');
      void queryClient.invalidateQueries({ queryKey: ['super-admin', 'subscriptions'] });
    },
    onError: (err) => setFormError((err as ApiError).message || 'Failed to create plan.'),
  });

  const handleCreate = () => {
    setMessage(null);
    setFormError(null);
    if (!name.trim() || !code.trim()) {
      setFormError('Plan name and code are required.');
      return;
    }
    const m = Number(monthlyPrice || 0);
    const y = Number(yearlyPrice || 0);
    if (Number.isNaN(m) || m < 0 || Number.isNaN(y) || y < 0) {
      setFormError('Prices must be valid non-negative numbers.');
      return;
    }
    createMutation.mutate({ name: name.trim(), code: code.trim().toUpperCase(), monthlyPrice: m, yearlyPrice: y });
  };

  const dash = data?.data;

  return (
    <ScreenContainer padded={false}>
      <CustomHeader title="SaaS Subscriptions" subtitle="Platform Plans & Billing (PKR)" showBack onBackPress={() => goBackOrReplace('/(super-admin)')} />

      <View style={styles.summaryRow}>
        <View style={styles.sumCard}>
          <Text style={styles.sumLabel}>Plans</Text>
          <Text style={styles.sumVal}>{dash?.counts.totalPlans ?? 0}</Text>
        </View>
        <View style={styles.sumCard}>
          <Text style={styles.sumLabel}>Active</Text>
          <Text style={[styles.sumVal, { color: colors.success }]}>{dash?.counts.activeSubscriptions ?? 0}</Text>
        </View>
        <View style={styles.sumCard}>
          <Text style={styles.sumLabel}>Trial</Text>
          <Text style={[styles.sumVal, { color: colors.warning }]}>{dash?.counts.trialSubscriptions ?? 0}</Text>
        </View>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.formTitle}>Create Subscription Plan</Text>
        {formError ? <ErrorMessage message={formError} /> : null}
        {message ? <Text style={styles.success}>{message}</Text> : null}
        <View style={styles.rowInputs}>
          <View style={{ flex: 2 }}>
            <CustomInput placeholder="Plan Name (e.g. Standard)" value={name} onChangeText={setName} />
          </View>
          <View style={{ flex: 1 }}>
            <CustomInput placeholder="Code" autoCapitalize="characters" value={code} onChangeText={setCode} />
          </View>
        </View>
        <View style={styles.rowInputs}>
          <View style={{ flex: 1 }}>
            <CustomInput placeholder="Monthly (PKR)" keyboardType="numeric" value={monthlyPrice} onChangeText={setMonthlyPrice} />
          </View>
          <View style={{ flex: 1 }}>
            <CustomInput placeholder="Yearly (PKR)" keyboardType="numeric" value={yearlyPrice} onChangeText={setYearlyPrice} />
          </View>
        </View>
        <CustomButton title="Create Plan" loading={createMutation.isPending} onPress={handleCreate} />
      </View>

      {isLoading ? (
        <LoadingIndicator message="Loading plans..." />
      ) : error ? (
        <View style={styles.pad}>
          <ErrorMessage message="Failed to load subscription plans." />
        </View>
      ) : (
        <FlatList
          data={dash?.plans ?? []}
          keyExtractor={(item) => item._id}
          refreshing={isRefetching}
          onRefresh={() => {
            void refetch();
          }}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              title="No subscription plans yet"
              description="Create your first SaaS plan above."
            />
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.meta}>{item.code}</Text>
                </View>
                <StatusBadge label={item.status} variant={item.status === 'active' ? 'success' : 'error'} />
              </View>
              <Text style={styles.price}>
                Rs. {item.monthlyPrice}/mo • Rs. {item.yearlyPrice}/yr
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
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sumLabel: { ...typography.caption, color: colors.textSecondary },
  sumVal: { ...typography.h3, color: colors.primaryDark, marginTop: 2 },
  formCard: {
    margin: spacing.lg,
    marginBottom: 0,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  formTitle: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.sm },
  rowInputs: { flexDirection: 'row', gap: spacing.sm },
  success: { ...typography.bodySmall, color: colors.success, fontWeight: '600', marginBottom: spacing.xs },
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
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { ...typography.h3, color: colors.textPrimary },
  meta: { ...typography.caption, color: colors.textSecondary },
  price: { ...typography.bodySmall, fontWeight: '600', color: colors.primaryDark, marginTop: spacing.sm },
});
