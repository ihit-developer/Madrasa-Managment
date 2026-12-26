import React, { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GraduationCap, LogOut, Menu, UserCheck, Users, Wallet } from 'lucide-react-native';
import { GlassScreen as ScreenContainer } from '@/components/teacher-glass/Glass';
import { GlassSidebar as SidebarDrawer } from '@/components/teacher-glass/GlassSidebar';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { superAdminApi } from '@/services/superAdminApi';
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

const formatPkr = (value: number) => `Rs. ${value.toLocaleString('en-PK')}`;

export default function SuperAdminDashboardScreen() {
  const insets = useSafeAreaInsets();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const overviewQuery = useQuery({
    queryKey: ['super-admin', 'overview'],
    queryFn: superAdminApi.getOverview,
  });

  const activitiesQuery = useQuery({
    queryKey: ['super-admin', 'activities'],
    queryFn: superAdminApi.getActivities,
  });

  const stats = overviewQuery.data?.data;
  const recentActivities = (activitiesQuery.data?.data.activities ?? []).slice(0, 6);

  const totalInvoiced = stats?.totalInvoiced ?? 0;
  const totalCollected = stats?.monthlyFeeCollection ?? 0;
  const percent =
    totalInvoiced > 0 ? Math.min(100, Math.round((totalCollected / totalInvoiced) * 100)) : 0;

  const metricRows = stats
    ? [
        {
          label: 'Total Teachers',
          sub: `${stats.activeTeachers} active • ${stats.inactiveTeachers} inactive`,
          value: stats.totalTeachers,
          Icon: Users,
        },
        {
          label: 'Total Students',
          sub: `${stats.activeStudents} active`,
          value: stats.totalStudents,
          Icon: GraduationCap,
        },
        {
          label: 'Pending Fees',
          sub: 'Outstanding balance',
          value: formatPkr(stats.pendingFeeAmount),
          Icon: Wallet,
        },
        {
          label: 'Audit Logs',
          sub: 'Recorded events',
          value: stats.totalAuditLogs,
          Icon: UserCheck,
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
            refreshing={overviewQuery.isRefetching || activitiesQuery.isRefetching}
            onRefresh={() => {
              void overviewQuery.refetch();
              void activitiesQuery.refetch();
            }}
            tintColor={C.emerald}
            colors={[C.emerald]}
          />
        }
      >
        <View style={s.welcome}>
          <Text style={s.greeting}>Assalamu Alaikum,</Text>
          <Text style={s.name}>{user?.name ?? 'System Owner'}</Text>
          <View style={s.roleRow}>
            <View style={s.role}>
              <Text style={s.roleText}>Super Admin</Text>
            </View>
            <Text style={s.greeting}>Platform Oversight</Text>
          </View>
        </View>

        <View style={s.body}>
          {overviewQuery.isLoading ? (
            <LoadingIndicator message="Loading overview..." />
          ) : overviewQuery.error ? (
            <ErrorMessage message="Failed to load dashboard statistics. Pull down to retry." />
          ) : stats ? (
            <>
              {/* Fee collection, framed as an arch */}
              <View style={s.hero}>
                <Text style={s.heroLabel}>Tuition Fees Collected</Text>
                <Text style={s.heroValue} numberOfLines={1} adjustsFontSizeToFit>
                  {formatPkr(totalCollected)}
                </Text>
                <View style={s.pill}>
                  <Text style={s.pillText}>{percent}% collected</Text>
                </View>
                <View style={s.track}>
                  <View style={[s.fill, { width: `${percent}%` }]} />
                </View>
                <View style={s.heroFooter}>
                  {[
                    { label: 'Invoiced', value: formatPkr(totalInvoiced), color: C.white },
                    { label: 'Pending', value: formatPkr(stats.pendingFeeAmount), color: C.gold },
                    { label: 'Students', value: stats.activeStudents, color: C.white },
                  ].map((item, i) => (
                    <View key={item.label} style={[s.footItem, i > 0 && s.footDivider]}>
                      <Text style={s.footLabel}>{item.label}</Text>
                      <Text
                        style={[s.footValue, { color: item.color }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {item.value}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              <Text style={s.section}>Platform Overview</Text>
              <View style={s.panel}>
                {metricRows.map(({ label, sub, value, Icon }, i) => (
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

          <Text style={s.section}>Recent Activity</Text>
          {activitiesQuery.isLoading ? (
            <LoadingIndicator message="Loading activity..." />
          ) : activitiesQuery.error ? (
            <ErrorMessage message="Failed to load activity. Pull down to retry." />
          ) : recentActivities.length === 0 ? (
            <View style={s.panel}>
              <EmptyState
                title="No recent activity"
                description="Audit events will appear here automatically."
              />
            </View>
          ) : (
            <View style={[s.panel, s.timeline]}>
              {recentActivities.map((item, i) => (
                <View key={item._id} style={s.event}>
                  <View style={s.rail}>
                    <View style={s.dot} />
                    {i < recentActivities.length - 1 && <View style={s.stem} />}
                  </View>
                  <View style={s.eventBody}>
                    <View style={s.eventTop}>
                      <StatusBadge label={item.action.replace(/_/g, ' ')} variant="neutral" />
                      <Text style={s.small}>
                        {new Date(item.createdAt).toLocaleDateString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                        })}
                      </Text>
                    </View>
                    <Text style={s.desc}>{item.description}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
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
  hero: {
    backgroundColor: C.deep,
    alignItems: 'center',
    paddingTop: 36,
    paddingHorizontal: 16,
    paddingBottom: 18,
    borderTopLeftRadius: 110,
    borderTopRightRadius: 110,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    borderWidth: 2,
    borderColor: C.gold,
  },
  heroLabel: { fontSize: 14, color: C.mint },
  heroValue: { fontSize: 38, fontWeight: '800', color: C.white, marginTop: 6 },
  pill: {
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: C.gold,
  },
  pillText: { fontSize: 12, fontWeight: '700', color: C.deep },
  track: {
    alignSelf: 'stretch',
    height: 10,
    borderRadius: 5,
    marginTop: 22,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  fill: { height: 10, borderRadius: 5, backgroundColor: C.gold },
  heroFooter: { flexDirection: 'row', alignSelf: 'stretch', marginTop: 18 },
  footItem: { flex: 1, alignItems: 'center', paddingHorizontal: 6 },
  footDivider: { borderLeftWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  footLabel: { fontSize: 12, color: C.mint },
  footValue: { fontSize: 16, fontWeight: '700', marginTop: 4 },
  section: { fontSize: 19, fontWeight: '800', color: C.ink, marginTop: 28, marginBottom: 12 },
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
  statValue: { fontSize: 22, fontWeight: '800', color: C.deep },
  timeline: { paddingTop: 18 },
  event: { flexDirection: 'row', gap: 12 },
  rail: { alignItems: 'center', width: 12 },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 5,
    borderWidth: 3,
    borderColor: C.emerald,
  },
  stem: { flex: 1, width: 2, marginTop: 4, backgroundColor: C.line },
  eventBody: { flex: 1, paddingBottom: 18 },
  eventTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  desc: { fontSize: 14, lineHeight: 20, color: C.ink, marginTop: 8 },
});
