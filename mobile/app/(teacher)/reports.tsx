import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, BookOpen, CalendarCheck, GraduationCap, Wallet } from 'lucide-react-native';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { reportsApi } from '@/services/reportsApi';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';

export default function TeacherReportsScreen() {
  const { data, isLoading, isRefetching, error, refetch } = useQuery({
    queryKey: ['teacher', 'reports', 'overview'],
    queryFn: () => reportsApi.getOverview(),
  });

  const ov = data?.data;

  const operations = ov
    ? [
        { title: 'Total Students', value: ov.students.total, note: `${ov.students.active} active`, Icon: GraduationCap },
        { title: 'Attendance Records', value: ov.attendance.totalRecords, note: 'Saved daily logs', Icon: CalendarCheck },
        { title: 'Quran Lessons', value: ov.academic.totalLessons, note: 'Hifz / Nazra / Qaida', Icon: BookOpen },
        { title: 'Announcements', value: ov.announcements.total, note: 'Total published/draft', Icon: BarChart3 },
      ]
    : [];

  const finances = ov
    ? [
        { title: 'Fees Collected', value: ov.fees.totalCollected, note: `Invoiced: Rs. ${ov.fees.totalInvoiced}`, color: colors.success },
        { title: 'Pending Fees', value: ov.fees.totalPending, note: 'Remaining balance', color: colors.warning },
        { title: 'Total Donations', value: ov.finance.totalDonations, note: `Restricted: Rs. ${ov.finance.restrictedDonations}`, color: colors.success },
        { title: 'Total Expenses', value: ov.finance.totalExpenses, note: 'Completed records', color: colors.error },
      ]
    : [];

  return (
    <ScreenContainer padded={false}>
      <CustomHeader title="Reports & Analytics" subtitle="Live Madrasa Metrics (PKR)" showBack onBackPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      {isLoading ? (
        <LoadingIndicator message="Generating analytics..." />
      ) : error || !ov ? (
        <View style={styles.pad}>
          <ErrorMessage message="Failed to load reports overview." />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors.primary} />
          }
        >
          <View style={styles.netCard}>
            <Text style={styles.netLabel}>Net recorded cash movement</Text>
            <Text style={styles.netValue} numberOfLines={1} adjustsFontSizeToFit>
              Rs. {ov.finance.netCashMovement}
            </Text>
            <Text style={styles.netHint}>Fee collections + donations − expenses</Text>
          </View>

          <Text style={styles.sectionTitle}>Financial summary</Text>
          <View style={styles.ledger}>
            {finances.map((row) => (
              <View key={row.title} style={styles.line}>
                <Wallet size={18} color={row.color} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.lineTitle}>{row.title}</Text>
                  <Text style={styles.note}>{row.note}</Text>
                </View>
                <Text style={[styles.amount, { color: row.color }]}>Rs. {row.value}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Enrollment and operations</Text>
          <View style={styles.grid}>
            {operations.map(({ title, value, note, Icon }) => (
              <View key={title} style={styles.tile}>
                <Icon size={20} color={colors.primaryDark} />
                <Text style={styles.tileValue}>{value}</Text>
                <Text style={styles.lineTitle}>{title}</Text>
                <Text style={styles.note}>{note}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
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
  pad: { padding: spacing.lg },
  content: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  netCard: { backgroundColor: colors.primaryDark, borderRadius: radius.lg, padding: spacing.xl },
  netLabel: { ...typography.bodySmall, color: colors.primaryLight },
  netValue: { ...typography.display, color: colors.textInverse, marginTop: spacing.xs },
  netHint: { ...typography.caption, color: colors.primaryLight, marginTop: spacing.sm },
  sectionTitle: { ...typography.h3, color: colors.textPrimary, marginTop: spacing.xl, marginBottom: spacing.md },
  ledger: { ...surface, paddingHorizontal: spacing.lg },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  lineTitle: { ...typography.bodySmall, fontWeight: '700', color: colors.textPrimary },
  note: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  amount: { ...typography.body, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tile: { ...surface, width: '47%', flexGrow: 1, padding: spacing.lg },
  tileValue: { ...typography.h2, color: colors.textPrimary, marginTop: spacing.md, marginBottom: spacing.xs },
});