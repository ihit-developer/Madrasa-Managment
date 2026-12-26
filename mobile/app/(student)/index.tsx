import React, { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Activity, CalendarCheck, GraduationCap, LogOut, Menu, User, Wallet } from 'lucide-react-native';
import { GlassScreen as ScreenContainer } from '@/components/teacher-glass/Glass';
import { GlassSidebar as SidebarDrawer } from '@/components/teacher-glass/GlassSidebar';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { CalendarDatePicker } from '@/components/forms/CalendarDatePicker';
import { StatusBadge } from '@/components/common/StatusBadge';
import { studentApi } from '@/services/studentApi';
import { useAuthStore } from '@/store/authStore';

const C = {
  deep: '#06362A',
  emerald: '#0E7A58',
  gold: '#E5B84B',
  mint: '#A8D5C2',
  white: '#FFFFFF',
  ink: '#10231D',
  muted: '#61726B',
  line: '#E3EAE6',
  tint: '#EDF5F1',
};

export default function StudentDashboardScreen() {
  const insets = useSafeAreaInsets();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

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

  const summaryRows = stats
    ? [
        {
          label: 'Attendance',
          sub: stats.moduleAvailability.attendance ? `${stats.totalAttendance} days` : 'Pending data',
          value: stats.moduleAvailability.attendance ? `${stats.attendancePercentage}%` : '—',
          Icon: CalendarCheck,
        },
        {
          label: 'Current Fee',
          sub: stats.moduleAvailability.fees ? `Due: Rs. ${stats.outstandingBalance}` : 'Pending data',
          value: stats.moduleAvailability.fees ? `Rs. ${stats.currentMonthFee}` : '—',
          Icon: Wallet,
        },
        {
          label: 'Academic Progress',
          sub: 'Overall progress',
          value: stats.moduleAvailability.academic ? `${stats.academicProgress}%` : '—',
          Icon: GraduationCap,
        },
        {
          label: 'Account Status',
          sub: `@${stats.profile.username}`,
          value: stats.profile.status.toUpperCase(),
          Icon: User,
        },
        {
          label: 'Notifications & Reminders',
          sub: 'Unread updates and fee reminders',
          value: stats.unreadNotifications,
          Icon: Activity,
        },
      ]
    : [];

  return (
    <ScreenContainer padded={false}>
      <View style={[s.appBar, { paddingTop: insets.top + 12 }]}>
        <Pressable
          onPress={() => setSidebarOpen(true)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Open menu"
          style={({ pressed }) => [s.menu, pressed && s.pressed]}
        >
          <Menu size={22} color={C.white} />
        </Pressable>
        <Text style={[s.appTitle, s.flex]}>Dashboard</Text>
        <Pressable
          onPress={() => void logout().then(() => router.replace('/(auth)/login'))}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Sign out"
          style={({ pressed }) => [s.menu, pressed && s.pressed]}
        >
          <LogOut size={18} color={C.white} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetch();
            }}
            tintColor={C.emerald}
            colors={[C.emerald]}
          />
        }
      >
        <View style={s.welcome}>
          <Text style={s.greeting}>Assalamu Alaikum,</Text>
          <Text style={s.name}>{user?.name ?? 'Student'}</Text>
          <View style={s.roleRow}>
            <View style={s.role}>
              <Text style={s.roleText}>Student</Text>
            </View>
            <Text style={s.greeting}>Personal Learning Portal</Text>
          </View>
        </View>

        <View style={s.body}>
          {isLoading ? (
            <LoadingIndicator message="Loading your dashboard..." />
          ) : error ? (
            <ErrorMessage message="Failed to load dashboard. Pull down to retry." />
          ) : stats ? (
            <>
              <Text style={[s.section, { marginTop: 4 }]}>My Summary</Text>
              <View style={s.panel}>
                {summaryRows.map(({ label, sub, value, Icon }, i) => (
                  <View key={label} style={[s.row, i > 0 && s.divider]}>
                    <View style={s.icon}>
                      <Icon size={22} color={C.emerald} />
                    </View>
                    <View style={s.flex}>
                      <Text style={s.strong}>{label}</Text>
                      <Text style={s.small}>{sub}</Text>
                    </View>
                    <Text style={s.statValue}>{value}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}

          <Text style={s.section}>Check Daily Activity by Date</Text>
          <View style={[s.panel, { padding: 16, gap: 10 }]}>
            <CalendarDatePicker value={selectedDate} onChange={setSelectedDate} />
            <View style={s.dateRow}>
              <Text style={s.small}>Attendance ({selectedDate})</Text>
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
                <Text style={s.small}>Not marked</Text>
              )}
            </View>
            <View style={[s.dateRow, s.divider, { paddingTop: 10 }]}>
              <Text style={s.small}>Fee Payments ({selectedDate})</Text>
              {dayPayments.length > 0 ? (
                <Text style={[s.strong, { color: C.emerald }]}>
                  Rs.{' '}
                  {dayPayments
                    .filter((p) => p.status !== 'reversed')
                    .reduce((sum, p) => sum + p.amount, 0)
                    .toLocaleString()}{' '}
                  ({dayPayments.length} {dayPayments.length === 1 ? 'record' : 'records'})
                </Text>
              ) : (
                <Text style={s.small}>No payments</Text>
              )}
            </View>
          </View>
        </View>
      </ScrollView>

      <SidebarDrawer visible={sidebarOpen} onClose={() => setSidebarOpen(false)} />
    </ScreenContainer>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.6 },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: C.deep,
  },
  menu: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  appTitle: { fontSize: 19, fontWeight: '700', color: C.white },
  welcome: {
    backgroundColor: C.deep,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 24,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    borderBottomWidth: 3,
    borderColor: C.gold,
  },
  greeting: { fontSize: 13, color: C.mint },
  name: { fontSize: 26, fontWeight: '800', color: C.white, marginTop: 2 },
  roleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  role: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 14, backgroundColor: C.gold },
  roleText: { fontSize: 12, fontWeight: '700', color: C.deep },
  body: {
    padding: 18,
    paddingBottom: 48,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  section: { fontSize: 19, fontWeight: '800', color: C.ink, marginTop: 24, marginBottom: 12 },
  panel: {
    backgroundColor: C.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.line,
    paddingHorizontal: 16,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16 },
  divider: { borderTopWidth: 1, borderColor: C.line },
  icon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.tint,
  },
  strong: { fontSize: 14, fontWeight: '700', color: C.ink },
  small: { fontSize: 12, color: C.muted, marginTop: 2 },
  statValue: { fontSize: 20, fontWeight: '800', color: C.deep },
  dateRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
