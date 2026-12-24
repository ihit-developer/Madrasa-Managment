import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, BookOpen, CalendarCheck, GraduationCap, Wallet } from 'lucide-react-native';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { DashboardCard } from '@/components/cards/DashboardCard';
import { reportsApi } from '@/services/reportsApi';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';

export default function TeacherReportsScreen() {
  const { data, isLoading, isRefetching, error, refetch } = useQuery({
    queryKey: ['teacher', 'reports', 'overview'],
    queryFn: () => reportsApi.getOverview(),
  });

  const ov = data?.data;

  return (
    <ScreenContainer padded={false}>
      <CustomHeader title="Reports & Analytics" subtitle="Live Madrasa Metrics (PKR)" showBack onBackPress={() => router.back()} />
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
          <Text style={styles.sectionTitle}>Enrollment & Operations</Text>
          <View style={styles.grid}>
            <DashboardCard
              title="Total Students"
              value={ov.students.total}
              subtitle={`${ov.students.active} active`}
              icon={<GraduationCap size={18} color={colors.primary} />}
              style={styles.card}
            />
            <DashboardCard
              title="Attendance Records"
              value={ov.attendance.totalRecords}
              subtitle="Saved daily logs"
              icon={<CalendarCheck size={18} color={colors.primary} />}
              style={styles.card}
            />
            <DashboardCard
              title="Quran Lessons"
              value={ov.academic.totalLessons}
              subtitle="Hifz / Nazra / Qaida"
              icon={<BookOpen size={18} color={colors.primary} />}
              style={styles.card}
            />
            <DashboardCard
              title="Announcements"
              value={ov.announcements.total}
              subtitle="Total published/draft"
              icon={<BarChart3 size={18} color={colors.primary} />}
              style={styles.card}
            />
          </View>

          <Text style={[styles.sectionTitle, { marginTop: spacing.xl }]}>Financial Summary (PKR)</Text>
          <View style={styles.grid}>
            <DashboardCard
              title="Fees Collected"
              value={`Rs. ${ov.fees.totalCollected}`}
              subtitle={`Invoiced: Rs. ${ov.fees.totalInvoiced}`}
              icon={<Wallet size={18} color={colors.success} />}
              style={styles.card}
            />
            <DashboardCard
              title="Pending Fees"
              value={`Rs. ${ov.fees.totalPending}`}
              subtitle="Remaining balance"
              icon={<Wallet size={18} color={colors.warning} />}
              style={styles.card}
            />
            <DashboardCard
              title="Total Donations"
              value={`Rs. ${ov.finance.totalDonations}`}
              subtitle={`Restricted: Rs. ${ov.finance.restrictedDonations}`}
              icon={<Wallet size={18} color={colors.success} />}
              style={styles.card}
            />
            <DashboardCard
              title="Total Expenses"
              value={`Rs. ${ov.finance.totalExpenses}`}
              subtitle="Completed records"
              icon={<Wallet size={18} color={colors.error} />}
              style={styles.card}
            />
          </View>

          <View style={styles.netCard}>
            <Text style={styles.netLabel}>Net Recorded Cash Movement</Text>
            <Text style={styles.netValue}>Rs. {ov.finance.netCashMovement}</Text>
            <Text style={styles.netHint}>Fee Collections + Donations − Expenses</Text>
          </View>
        </ScrollView>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  pad: { padding: spacing.lg },
  content: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  sectionTitle: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  card: { width: '47.5%', flexGrow: 1 },
  netCard: {
    marginTop: spacing.xl,
    backgroundColor: colors.primaryDark,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
  },
  netLabel: { ...typography.bodySmall, color: colors.primaryLight },
  netValue: { ...typography.display, color: colors.secondary, marginTop: spacing.xs },
  netHint: { ...typography.caption, color: colors.primaryLight, marginTop: spacing.xs },
});
