import { useEffect, useState } from "react";
import {
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, CheckCircle2, Wallet } from "lucide-react-native";
import { ScreenContainer } from "@/components/common/ScreenContainer";
import { CustomHeader } from "@/components/navigation/CustomHeader";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { CustomButton } from "@/components/forms/CustomButton";
import { feeApi } from "@/services/feeApi";
import { ApiError } from "@/services/api";
import { colors } from "@/constants/colors";
import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { shadows } from "@/theme";

const getCurrentPeriod = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

export default function TeacherFeesScreen() {
  const queryClient = useQueryClient();

  const [hifzFee, setHifzFee] = useState("0");
  const [nazraFee, setNazraFee] = useState("0");
  const [qaidaFee, setQaidaFee] = useState("0");
  const [otherFee, setOtherFee] = useState("0");
  const [dueDay, setDueDay] = useState("10");

  const [billingPeriod, setBillingPeriod] = useState(getCurrentPeriod());
  const [isEditingRates, setIsEditingRates] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const ratesQuery = useQuery({
    queryKey: ["teacher", "fees", "category-rates"],
    queryFn: feeApi.getCategoryRates,
  });

  const resetRates = () => {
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
  };

  useEffect(resetRates, [ratesQuery.data]);

  const { data, isRefetching, refetch } = useQuery({
    queryKey: ["teacher", "fees", "invoices"],
    queryFn: feeApi.listInvoices,
  });

  const invalidateFees = () => {
    void queryClient.invalidateQueries({
      queryKey: ["teacher", "fees", "invoices"],
    });
    void queryClient.invalidateQueries({
      queryKey: ["teacher", "fees", "category-rates"],
    });
    void queryClient.invalidateQueries({
      queryKey: ["teacher", "reports", "overview"],
    });
  };

  const saveRatesMutation = useMutation({
    mutationFn: feeApi.updateCategoryRates,
    onSuccess: (res) => {
      setMessage(res.message);
      setFormError(null);
      setIsEditingRates(false);
      invalidateFees();
    },
    onError: (err) =>
      setFormError(
        (err as ApiError).message || "Failed to save category fees.",
      ),
  });

  const generateMutation = useMutation({
    mutationFn: feeApi.generateMonthly,
    onSuccess: (res) => {
      setMessage(res.message);
      setFormError(null);
      invalidateFees();
    },
    onError: (err) =>
      setFormError((err as ApiError).message || "Failed to generate invoices."),
  });

  const clearNotices = () => {
    setMessage(null);
    setFormError(null);
  };

  const handleSaveRates = () => {
    clearNotices();
    const h = Number(hifzFee);
    const n = Number(nazraFee);
    const q = Number(qaidaFee);
    const o = Number(otherFee);
    const d = Number(dueDay);
    if ([h, n, q, o].some((v) => Number.isNaN(v) || v < 0)) {
      setFormError("Category fee amounts must be valid non-negative numbers.");
      return;
    }
    if (Number.isNaN(d) || d < 1 || d > 28) {
      setFormError("Due day must be between 1 and 28.");
      return;
    }
    saveRatesMutation.mutate({
      hifz: h,
      nazra: n,
      qaida: q,
      other: o,
      defaultDueDay: d,
    });
  };

  const handleGenerate = () => {
    clearNotices();
    if (!/^\d{4}-\d{2}$/.test(billingPeriod.trim())) {
      setFormError("Billing period must be YYYY-MM.");
      return;
    }
    generateMutation.mutate({ billingPeriod: billingPeriod.trim() });
  };

  const startEditing = () => {
    clearNotices();
    setIsEditingRates(true);
  };

  const summary = data?.data.summary;

  const rates = [
    { label: "Hifz", value: hifzFee, onChange: setHifzFee },
    { label: "Nazra", value: nazraFee, onChange: setNazraFee },
    { label: "Qaida", value: qaidaFee, onChange: setQaidaFee },
    { label: "Other", value: otherFee, onChange: setOtherFee },
  ];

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
        onBackPress={() =>
          router.canGoBack() ? router.back() : router.replace("/")
        }
      />

      <View style={styles.body}>
        <View style={styles.banner}>
          <Text style={styles.bannerLabel}>Pending balance</Text>
          <Text style={styles.bannerValue}>
            Rs. {summary?.totalPending ?? 0}
          </Text>
          <View style={styles.bannerFooter}>
            <Text style={styles.bannerLabel}>Active invoiced</Text>
            <Text style={styles.bannerSmall}>
              Rs. {summary?.totalInvoiced ?? 0}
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

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Wallet size={18} color={colors.primaryDark} />
            <Text style={styles.cardTitle}>Category tuition fees</Text>
            {!isEditingRates ? (
              <CustomButton
                title="Edit"
                variant="secondary"
                fullWidth={false}
                style={styles.editBtn}
                onPress={startEditing}
              />
            ) : null}
          </View>
          <Text style={styles.helper}>
            Invoices are auto-generated on the 1st of every month using each
            student&apos;s category rate.
          </Text>

          {rates.map((rate) => (
            <View key={rate.label} style={styles.line}>
              <Text style={styles.lineLabel}>{rate.label}</Text>
              <Text style={styles.currency}>Rs.</Text>
              <TextInput
                style={[styles.input, isEditingRates && styles.inputActive]}
                keyboardType="numeric"
                value={rate.value}
                onChangeText={rate.onChange}
                editable={isEditingRates}
                placeholder="0"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
          ))}

          <View style={styles.line}>
            <Text style={styles.lineLabel}>Monthly due day (1–28)</Text>
            <TextInput
              style={[styles.input, isEditingRates && styles.inputActive]}
              keyboardType="numeric"
              value={dueDay}
              onChangeText={setDueDay}
              editable={isEditingRates}
              maxLength={2}
            />
          </View>

          <View style={styles.actions}>
            {isEditingRates ? (
              <>
                <CustomButton
                  title="Cancel"
                  variant="outline"
                  fullWidth={false}
                  style={{ flex: 1 }}
                  onPress={() => {
                    resetRates();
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
              </>
            ) : (
              <CustomButton
                title="Edit Category Fees"
                variant="outline"
                fullWidth={false}
                style={{ flex: 1 }}
                onPress={startEditing}
              />
            )}
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <CalendarDays size={18} color={colors.primaryDark} />
            <Text style={styles.cardTitle}>Generate monthly invoices</Text>
          </View>

          <View style={styles.line}>
            <Text style={styles.lineLabel}>Billing month (YYYY-MM)</Text>
            <TextInput
              style={[styles.input, styles.inputActive]}
              value={billingPeriod}
              onChangeText={setBillingPeriod}
              placeholder="2026-12"
            />
          </View>

          <View style={styles.stack}>
            <CustomButton
              title="Generate Using Category Fees"
              loading={generateMutation.isPending}
              onPress={handleGenerate}
            />
            <CustomButton
              title="Go to Tuition Fee Collection"
              variant="outline"
              onPress={() => router.push("/(teacher)/payments")}
            />
          </View>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: spacing["3xl"] },
  body: { padding: spacing.lg, gap: spacing.lg },
  banner: {
    backgroundColor: "#123F2A",
    borderRadius: radius.lg,
    padding: spacing.xl,
    ...shadows.md,
  },
  bannerLabel: { ...typography.bodySmall, color: colors.primaryLight },
  bannerValue: {
    ...typography.h2,
    fontSize: 34,
    lineHeight: 42,
    color: colors.textInverse,
    marginTop: 4,
  },
  bannerFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.18)",
  },
  bannerSmall: { ...typography.h3, color: colors.textInverse },
  successBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.successLight,
    borderRadius: radius.md,
    padding: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.success,
  },
  successText: {
    ...typography.bodySmall,
    color: colors.primaryDark,
    fontWeight: "600",
    flex: 1,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...shadows.sm,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  cardTitle: { ...typography.h3, color: colors.textPrimary, flex: 1 },
  editBtn: { height: 32, paddingHorizontal: spacing.md },
  helper: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    lineHeight: 18,
  },
  line: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  lineLabel: {
    ...typography.bodySmall,
    fontWeight: "600",
    color: colors.textPrimary,
    flex: 1,
  },
  currency: { ...typography.bodySmall, color: colors.textSecondary },
  input: {
    width: 108,
    height: 40,
    paddingVertical: 0,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "transparent",
    textAlign: "right",
    ...typography.bodySmall,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  inputActive: {
    borderColor: colors.primary,
    backgroundColor: colors.background,
  },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md },
  stack: { gap: spacing.sm, marginTop: spacing.md },
});
