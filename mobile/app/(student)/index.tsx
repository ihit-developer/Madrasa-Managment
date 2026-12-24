import React, { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Activity, CalendarCheck, GraduationCap, User, Wallet } from 'lucide-react-native';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { DashboardCard } from '@/components/cards/DashboardCard';
import { DashboardAppBar } from '@/components/navigation/DashboardAppBar';
import { WelcomeHeader } from '@/components/navigation/WelcomeHeader';
import { SidebarDrawer } from '@/components/navigation/SidebarDrawer';
import { CalendarDatePicker } from '@/components/forms/CalendarDatePicker';
import { StatusBadge } from '@/components/common/StatusBadge';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { studentApi } from '@/services/studentApi';

export default function StudentDashboardScreen() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));

  const { data, isLoading, isRefetching, error, refetch } = useQuery({
    queryKey: ['student', 'overview'],
    queryFn: studentApi.getOverview,
    staleTime: 0,
    refetchInterval: 15_000,
  });

  const attendanceQuery = useQuery({
    queryKey: ['student', 'attendance'],
    queryFn: async () => (await studentApi.getAttendance()).data ?? null,
  });

  const paymentsQuery = useQuery({
    queryKey: ['student', 'payments'],
    queryFn: async () => (await studentApi.getPayments()).data ?? null,
  });

  const dayAttendance = useMemo(
    () =>
      (attendanceQuery.data?.records ?? []).find(
        (r) => new Date(r.attendanceDate).toISOString().slice(0, 10) === selectedDate,
      ),
    [attendanceQuery.data, selectedDate],
  );

  const dayPayments = useMemo(
    () =>
      (paymentsQuery.data?.payments ?? []).filter(
        (p) => new Date(p.paymentDate).toISOString().slice(0, 10) === selectedDate,
      ),
    [paymentsQuery.data, selectedDate],
  );

  const stats = data?.data;

  return (
    <ScreenContainer padded={false}>
      <DashboardAppBar title="Dashboard" onMenuPress={() => setSidebarOpen(true)} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetch();
            }}
            tintColor={colors.primary}
          />
        }
      >
        <WelcomeHeader subtitle="Personal Learning Portal" />
        <View style={styles.body}>
          {isLoading ? (
            <LoadingIndicator message="Loading your dashboard..." />
          ) : error ? (
            <ErrorMessage message="Failed to load dashboard. Pull down to retry." />
          ) : stats ? (
            <>
              <Text style={styles.sectionTitle}>My Summary</Text>
              <View style={styles.grid}>
                <DashboardCard
                  title="Attendance"
                  value={stats.moduleAvailability.attendance ? `${stats.attendancePercentage}%` : '—'}
                  subtitle={stats.moduleAvailability.attendance ? `${stats.totalAttendance} days` : 'Pending data'}
                  icon={<CalendarCheck size={18} color={colors.primary} />}
                  style={styles.gridCard}
                />
                <DashboardCard
                  title="Current Fee"
                  value={stats.moduleAvailability.fees ? `Rs. ${stats.currentMonthFee}` : '—'}
                  subtitle={stats.moduleAvailability.fees ? `Due: Rs. ${stats.outstandingBalance}` : 'Pending data'}
                  icon={<Wallet size={18} color={colors.primary} />}
                  style={styles.gridCard}
                />
                <DashboardCard
                  title="Academic"
                  value={stats.moduleAvailability.academic ? `${stats.academicProgress}%` : '—'}
                  subtitle={stats.moduleAvailability.academic ? 'Overall progress' : 'Pending data'}
                  icon={<GraduationCap size={18} color={colors.primary} />}
                  style={styles.gridCard}
                />
                <DashboardCard
                  title="Account Status"
                  value={stats.profile.status.toUpperCase()}
                  subtitle={`@${stats.profile.username}`}
                  icon={<User size={18} color={colors.primary} />}
                  style={styles.gridCard}
                />
                <DashboardCard
                  title="Notifications"
                  value={stats.unreadNotifications}
                  subtitle="Unread updates and reminders"
                  icon={<Activity size={18} color={colors.primary} />}
                  style={styles.gridCard}
                />
              </View>
            </>
          ) : null}

          <View style={styles.dateCard}>
            <Text style={styles.dateCardTitle}>Check Daily Activity by Date</Text>
            <CalendarDatePicker value={selectedDate} onChange={setSelectedDate} />
            <View style={styles.dateRow}>
              <Text style={styles.dateLabel}>Attendance ({selectedDate})</Text>
              {dayAttendance ? (
                <StatusBadge
                  status={
                    dayAttendance.status === 'present'
                      ? 'paid'
                      : dayAttendance.status === 'absent'
                        ? 'error'
                        : 'partial'
                  }
                  label={dayAttendance.status.toUpperCase()}
                />
              ) : (
                <Text style={styles.dateEmpty}>Not marked</Text>
              )}
            </View>
            <View style={styles.dateRow}>
              <Text style={styles.dateLabel}>Fee Payments ({selectedDate})</Text>
              {dayPayments.length > 0 ? (
                <Text style={styles.dateValue}>
                  Rs.{' '}
                  {dayPayments
                    .filter((p) => p.status !== 'reversed')
                    .reduce((sum, p) => sum + p.amount, 0)
                    .toLocaleString()}{' '}
                  ({dayPayments.length} {dayPayments.length === 1 ? 'record' : 'records'})
                </Text>
              ) : (
                <Text style={styles.dateEmpty}>No payments</Text>
              )}
            </View>
          </View>

          <View style={styles.noticeBox}>
            <Text style={styles.noticeText}>
              Use the menu button at the top-left to view your Fees, Attendance, Academic Progress,
              Timetable, and Announcements.
            </Text>
          </View>
        </View>
      </ScrollView>
      <SidebarDrawer visible={sidebarOpen} onClose={() => setSidebarOpen(false)} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.primaryDark,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing['2xl'],
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  menuBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  greeting: { ...typography.caption, color: colors.primaryLight },
  title: { ...typography.h2, color: colors.textInverse },
  subtitle: { ...typography.caption, color: colors.secondary, marginTop: 2 },
  body: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  sectionTitle: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  gridCard: { width: '47.5%', flexGrow: 1 },
  noticeBox: {
    marginTop: spacing.xl,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  noticeText: {
    ...typography.caption,
    color: colors.primaryDark,
    textAlign: 'center',
  },
  dateCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  dateCardTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 4,
  },
  dateLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  dateValue: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.success,
  },
  dateEmpty: {
    ...typography.caption,
    color: colors.textMuted,
  },
});
