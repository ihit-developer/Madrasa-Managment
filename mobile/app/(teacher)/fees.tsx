import React, { useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, CheckCircle2, Wallet } from 'lucide-react-native';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { CustomButton } from '@/components/forms/CustomButton';
import { feeApi } from '@/services/feeApi';
import { ApiError } from '@/services/api';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';

const getCurrentPeriod = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

export default function TeacherFeesScreen() {
  const queryClient = useQueryClient();

  const [hifzFee, setHifzFee] = useState('0');
  const [nazraFee, setNazraFee] = useState('0');
  const [qaidaFee, setQaidaFee] = useState('0');
  const [otherFee, setOtherFee] = useState('0');
  const [dueDay, setDueDay] = useState('10');

  const [billingPeriod, setBillingPeriod] = useState(getCurrentPeriod());
  const [isEditingRates, setIsEditingRates] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const ratesQuery = useQuery({
    queryKey: ['teacher', 'fees', 'category-rates'],
    queryFn: feeApi.getCategoryRates,
  });

  useEffect(() => {
    const r = ratesQuery.data?.data.rates;
    if (r) {
      setHifzFee(String(r.hifz ?? 0));
      setNazraFee(String(r.nazra ?? 0));
      setQaidaFee(String(r.qaida ?? 0));
      setOtherFee(String(r.other ?? 0));
    }
    if (ratesQuery.data?.data.defaultDueDay) {
      setDueDay(String(ratesQuery.data.data.defaultDueDay));
    }
  }, [ratesQuery.data]);

  const { data, isRefetching, refetch } = useQuery({
    queryKey: ['teacher', 'fees', 'invoices'],
    queryFn: feeApi.listInvoices,
  });

  const invalidateFees = () => {
    void queryClient.invalidateQueries({ queryKey: ['teacher', 'fees', 'invoices'] });
    void queryClient.invalidateQueries({ queryKey: ['teacher', 'fees', 'category-rates'] });
    void queryClient.invalidateQueries({ queryKey: ['teacher', 'reports', 'overview'] });
  };

  const saveRatesMutation = useMutation({
    mutationFn: feeApi.updateCategoryRates,
    onSuccess: (res) => {
      setMessage(res.message);
      setFormError(null);
      setIsEditingRates(false);
      invalidateFees();
    },
    onError: (err) => setFormError((err as ApiError).message || 'Failed to save category fees.'),
  });

  const generateMutation = useMutation({
    mutationFn: feeApi.generateMonthly,
    onSuccess: (res) => {
      setMessage(res.message);
      setFormError(null);
      invalidateFees();
    },
    onError: (err) => setFormError((err as ApiError).message || 'Failed to generate invoices.'),
  });

  const handleSaveRates = () => {
    setMessage(null);
    setFormError(null);
    const h = Number(hifzFee);
    const n = Number(nazraFee);
    const q = Number(qaidaFee);
    const o = Number(otherFee);
    const d = Number(dueDay);
    if ([h, n, q, o].some((v) => Number.isNaN(v) || v < 0)) {
      setFormError('Category fee amounts must be valid non-negative numbers.');
      return;
    }
    if (Number.isNaN(d) || d < 1 || d > 28) {
      setFormError('Due day must be between 1 and 28.');
      return;
    }
    saveRatesMutation.mutate({ hifz: h, nazra: n, qaida: q, other: o, defaultDueDay: d });
  };

  const handleGenerate = () => {
    setMessage(null);
    setFormError(null);
    if (!/^\d{4}-\d{2}$/.test(billingPeriod.trim())) {
      setFormError('Billing period must be YYYY-MM.');
      return;
    }
    generateMutation.mutate({ billingPeriod: billingPeriod.trim() });
  };

  const summary = data?.data.summary;

  return (
    <ScreenContainer
      padded={false}
      scrollable
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching || ratesQuery.isRefetching}
          onRefresh={() => {
            void refetch();
            void ratesQuery.refetch();
          }}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <CustomHeader
        title="Tuition Fee Setup"
        subtitle="Set rates and prepare monthly invoices"
        showBack
        onBackPress={() => router.back()}
      />

      <View style={styles.body}>
        {/* Emerald Summary Banner */}
        <View style={styles.banner}>
          <View style={styles.bannerStat}>
            <Text style={styles.bannerLabel}>Active Invoiced</Text>
            <Text style={styles.bannerValue}>Rs. {summary?.totalInvoiced ?? 0}</Text>
          </View>
          <View style={styles.bannerDivider} />
          <View style={styles.bannerStat}>
            <Text style={styles.bannerLabel}>Pending Balance</Text>
            <Text style={[styles.bannerValue, { color: colors.secondary }]}>
              Rs. {summary?.totalPending ?? 0}
            </Text>
          </View>
        </View>

        {formError ? <ErrorMessage message={formError} /> : null}
        {message ? (
          <View style={styles.successBox}>
            <CheckCircle2 size={16} color={colors.success} />
            <Text style={styles.successText}>{message}</Text>
          </View>
        ) : null}

        {/* 2x2 Category Rate Grid */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardHeader}>
              <Wallet size={18} color={colors.primary} />
              <Text style={styles.cardTitle}>Category Tuition Fees</Text>
            </View>
            {!isEditingRates ? (
              <CustomButton
                title="Edit"
                variant="secondary"
                fullWidth={false}
                style={styles.editTopBtn}
                onPress={() => {
                  setMessage(null);
                  setFormError(null);
                  setIsEditingRates(true);
                }}
              />
            ) : null}
          </View>
          <Text style={styles.helper}>
            Invoices are auto-generated on the 1st of every month using each student&apos;s category rate.
          </Text>

          <View style={styles.rateGrid}>
            <View style={[styles.rateTile, !isEditingRates && styles.rateTileLocked]}>
              <Text style={styles.rateLabel}>HIFZ</Text>
              <View style={styles.rateInputRow}>
                <Text style={styles.currencyPrefix}>Rs.</Text>
                <TextInput
                  style={styles.rateInput}
                  keyboardType="numeric"
                  value={hifzFee}
                  onChangeText={setHifzFee}
                  editable={isEditingRates}
                  placeholder="0"
                  placeholderTextColor={colors.textSecondary}
                />
              </View>
            </View>

            <View style={[styles.rateTile, !isEditingRates && styles.rateTileLocked]}>
              <Text style={styles.rateLabel}>NAZRA</Text>
              <View style={styles.rateInputRow}>
                <Text style={styles.currencyPrefix}>Rs.</Text>
                <TextInput
                  style={styles.rateInput}
                  keyboardType="numeric"
                  value={nazraFee}
                  onChangeText={setNazraFee}
                  editable={isEditingRates}
                  placeholder="0"
                  placeholderTextColor={colors.textSecondary}
                />
              </View>
            </View>

            <View style={[styles.rateTile, !isEditingRates && styles.rateTileLocked]}>
              <Text style={styles.rateLabel}>QAIDA</Text>
              <View style={styles.rateInputRow}>
                <Text style={styles.currencyPrefix}>Rs.</Text>
                <TextInput
                  style={styles.rateInput}
                  keyboardType="numeric"
                  value={qaidaFee}
                  onChangeText={setQaidaFee}
                  editable={isEditingRates}
                  placeholder="0"
                  placeholderTextColor={colors.textSecondary}
                />
              </View>
            </View>

            <View style={[styles.rateTile, !isEditingRates && styles.rateTileLocked]}>
              <Text style={styles.rateLabel}>OTHER</Text>
              <View style={styles.rateInputRow}>
                <Text style={styles.currencyPrefix}>Rs.</Text>
                <TextInput
                  style={styles.rateInput}
                  keyboardType="numeric"
                  value={otherFee}
                  onChangeText={setOtherFee}
                  editable={isEditingRates}
                  placeholder="0"
                  placeholderTextColor={colors.textSecondary}
                />
              </View>
            </View>
          </View>

          <View style={styles.dueRow}>
            <Text style={styles.dueLabel}>Monthly Due Day (1–28)</Text>
            <TextInput
              style={[styles.dueInput, !isEditingRates && styles.rateTileLocked]}
              keyboardType="numeric"
              value={dueDay}
              onChangeText={setDueDay}
              editable={isEditingRates}
              maxLength={2}
            />
          </View>

          {isEditingRates ? (
            <View style={styles.editActionsRow}>
              <CustomButton
                title="Cancel"
                variant="outline"
                fullWidth={false}
                style={{ flex: 1 }}
                onPress={() => {
                  const r = ratesQuery.data?.data.rates;
                  if (r) {
                    setHifzFee(String(r.hifz ?? 0));
                    setNazraFee(String(r.nazra ?? 0));
                    setQaidaFee(String(r.qaida ?? 0));
                    setOtherFee(String(r.other ?? 0));
                  }
                  if (ratesQuery.data?.data.defaultDueDay) {
                    setDueDay(String(ratesQuery.data.data.defaultDueDay));
                  }
                  setFormError(null);
                  setIsEditingRates(false);
                }}
              />
              <CustomButton
                title="Save Changes"
                fullWidth={false}
                style={{ flex: 1.5 }}
                loading={saveRatesMutation.isPending}
                onPress={handleSaveRates}
              />
            </View>
          ) : (
            <CustomButton
              title="Edit Category Fees"
              variant="outline"
              onPress={() => {
                setMessage(null);
                setFormError(null);
                setIsEditingRates(true);
              }}
            />
          )}
        </View>

        {/* Manual Generation Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <CalendarDays size={18} color={colors.primary} />
            <Text style={styles.cardTitle}>Generate Monthly Invoices</Text>
          </View>

          <View style={styles.dueRow}>
            <Text style={styles.dueLabel}>Billing Month (YYYY-MM)</Text>
            <TextInput
              style={[styles.dueInput, { width: 110 }]}
              value={billingPeriod}
              onChangeText={setBillingPeriod}
              placeholder="2026-12"
            />
          </View>

          <CustomButton
            title="Generate Using Category Fees"
            loading={generateMutation.isPending}
            onPress={handleGenerate}
          />
          <View style={{ marginTop: spacing.sm }}>
            <CustomButton
              title="Go to Tuition Fee Collection"
              variant="outline"
              onPress={() => router.push('/(teacher)/payments')}
            />
          </View>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: spacing['3xl'] },
  body: { padding: spacing.lg, gap: spacing.md },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#123F2A',
    borderRadius: radius.xl,
    padding: spacing.xl,
    ...shadows.md,
  },
  bannerStat: { flex: 1, alignItems: 'center' },
  bannerDivider: {
    width: 1,
    height: 36,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  bannerLabel: { ...typography.caption, color: colors.primaryLight },
  bannerValue: { ...typography.h2, color: colors.textInverse, marginTop: 4 },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.successLight,
    borderRadius: radius.lg,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.success,
  },
  successText: { ...typography.caption, color: colors.primaryDark, fontWeight: '600', flex: 1 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  editTopBtn: {
    height: 32,
    paddingHorizontal: spacing.md,
  },
  rateTileLocked: {
    opacity: 0.78,
  },
  editActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  cardTitle: { ...typography.h3, color: colors.textPrimary },
  helper: { ...typography.caption, color: colors.textSecondary, marginBottom: spacing.md },
  rateGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  rateTile: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rateLabel: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.primaryDark,
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  rateInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  currencyPrefix: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  rateInput: {
    flex: 1,
    ...typography.h3,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  dueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  dueLabel: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  dueInput: {
    width: 68,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    textAlign: 'center',
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.textPrimary,
  },
});
