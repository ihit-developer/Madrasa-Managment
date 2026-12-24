import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Activity, GraduationCap, UserCheck, Users, Wallet } from 'lucide-react-native';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DashboardAppBar } from '@/components/navigation/DashboardAppBar';
import { WelcomeHeader } from '@/components/navigation/WelcomeHeader';
import { SidebarDrawer } from '@/components/navigation/SidebarDrawer';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { superAdminApi } from '@/services/superAdminApi';
import { shadows } from '@/theme';

const formatPkr = (value: number) => `Rs. ${value.toLocaleString('en-PK')}`;

export default function SuperAdminDashboardScreen() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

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
  const collectionPercent =
    totalInvoiced > 0 ? Math.min(100, Math.round((totalCollected / totalInvoiced) * 100)) : 0;

  return (
    <ScreenContainer padded={false}>
      <DashboardAppBar title="Dashboard" onMenuPress={() => setSidebarOpen(true)} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={overviewQuery.isRefetching || activitiesQuery.isRefetching}
            onRefresh={() => {
              void overviewQuery.refetch();
              void activitiesQuery.refetch();
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <WelcomeHeader subtitle="Platform Oversight" />

        <View style={styles.body}>
          {overviewQuery.isLoading ? (
            <LoadingIndicator message="Loading overview..." />
          ) : overviewQuery.error ? (
            <ErrorMessage message="Failed to load dashboard statistics. Pull down to retry." />
          ) : stats ? (
            <>
              {/* Hero Fee Collection Card (Matches Teacher UI) */}
              <View style={styles.heroCard}>
                <View style={styles.heroTop}>
                  <View>
                    <Text style={styles.heroLabel}>Tuition Fees Collected</Text>
                    <Text style={styles.heroValue}>{formatPkr(totalCollected)}</Text>
                  </View>
                  <View style={styles.heroPill}>
                    <Text style={styles.heroPillText}>{collectionPercent}%</Text>
                  </View>
                </View>

                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${collectionPercent}%` }]} />
                </View>

                <View style={styles.heroFooter}>
                  <View style={styles.heroFootItem}>
                    <Text style={styles.heroFootLabel}>Invoiced</Text>
                    <Text style={styles.heroFootVal}>{formatPkr(totalInvoiced)}</Text>
                  </View>
                  <View style={styles.heroDivider} />
                  <View style={styles.heroFootItem}>
                    <Text style={styles.heroFootLabel}>Pending</Text>
                    <Text style={[styles.heroFootVal, { color: colors.secondary }]}>
                      {formatPkr(stats.pendingFeeAmount)}
                    </Text>
                  </View>
                  <View style={styles.heroDivider} />
                  <View style={styles.heroFootItem}>
                    <Text style={styles.heroFootLabel}>Students</Text>
                    <Text style={styles.heroFootVal}>{stats.activeStudents}</Text>
                  </View>
                </View>
              </View>

              {/* 2x2 Key Metrics Grid */}
              <Text style={styles.sectionTitle}>Platform Overview</Text>
              <View style={styles.grid}>
                <View style={styles.statCard}>
                  <View style={[styles.iconBox, { backgroundColor: colors.primaryLight }]}>
                    <Users size={18} color={colors.primaryDark} />
                  </View>
                  <Text style={styles.statValue}>{stats.totalTeachers}</Text>
                  <Text style={styles.statLabel}>Total Teachers</Text>
                  <Text style={styles.statSub}>
                    {stats.activeTeachers} active • {stats.inactiveTeachers} inactive
                  </Text>
                </View>

                <View style={styles.statCard}>
                  <View style={[styles.iconBox, { backgroundColor: colors.primaryLight }]}>
                    <GraduationCap size={18} color={colors.primaryDark} />
                  </View>
                  <Text style={styles.statValue}>{stats.totalStudents}</Text>
                  <Text style={styles.statLabel}>Total Students</Text>
                  <Text style={styles.statSub}>{stats.activeStudents} active</Text>
                </View>

                <View style={styles.statCard}>
                  <View style={[styles.iconBox, { backgroundColor: colors.primaryLight }]}>
                    <Wallet size={18} color={colors.primaryDark} />
                  </View>
                  <Text style={styles.statValue}>{formatPkr(stats.pendingFeeAmount)}</Text>
                  <Text style={styles.statLabel}>Pending Fees</Text>
                  <Text style={styles.statSub}>Outstanding balance</Text>
                </View>

                <View style={styles.statCard}>
                  <View style={[styles.iconBox, { backgroundColor: colors.primaryLight }]}>
                    <UserCheck size={18} color={colors.primaryDark} />
                  </View>
                  <Text style={styles.statValue}>{stats.totalAuditLogs}</Text>
                  <Text style={styles.statLabel}>Audit Logs</Text>
                  <Text style={styles.statSub}>Recorded events</Text>
                </View>
              </View>
            </>
          ) : null}

          {/* Recent Platform Activity */}
          <View style={styles.sectionHeaderRow}>
            <Activity size={17} color={colors.primaryDark} />
            <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>
              Recent Platform Activity
            </Text>
          </View>

          {recentActivities.length === 0 ? (
            <View style={styles.emptyWrap}>
              <EmptyState
                title="No recent activity"
                description="System and teacher events will appear here automatically."
              />
            </View>
          ) : (
            <View style={styles.activityList}>
              {recentActivities.map((item) => (
                <View key={item._id} style={styles.activityCard}>
                  <View style={styles.activityTop}>
                    <StatusBadge label={item.action} variant="neutral" />
                    <Text style={styles.activityTime}>
                      {new Date(item.createdAt).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                      })}
                    </Text>
                  </View>
                  <Text style={styles.activityDesc}>{item.description}</Text>
                  <Text style={styles.activityActor}>{item.actorName}</Text>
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

const styles = StyleSheet.create({
  body: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  heroCard: {
    backgroundColor: colors.primaryDark,
    borderRadius: radius.xl,
    padding: spacing.xl,
    marginBottom: spacing.xl,
    ...shadows.md,
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroLabel: { ...typography.caption, color: colors.primaryLight, letterSpacing: 0.4 },
  heroValue: { ...typography.h1, color: colors.textInverse, marginTop: 4 },
  heroPill: {
    backgroundColor: 'rgba(212, 175, 55, 0.2)',
    borderWidth: 1,
    borderColor: colors.secondary,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  heroPillText: { ...typography.caption, color: colors.secondary, fontWeight: '700' },
  progressTrack: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.16)',
    marginTop: spacing.lg,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: colors.secondary, borderRadius: radius.full },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.14)',
  },
  heroFootItem: { flex: 1, alignItems: 'center' },
  heroDivider: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.16)' },
  heroFootLabel: { ...typography.caption, color: colors.primaryLight, fontSize: 11 },
  heroFootVal: { ...typography.bodySmall, fontWeight: '700', color: colors.textInverse, marginTop: 2 },
  sectionTitle: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.md },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  statCard: {
    width: '47.5%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  statValue: { ...typography.h2, color: colors.textPrimary },
  statLabel: { ...typography.bodySmall, fontWeight: '600', color: colors.textPrimary, marginTop: 2 },
  statSub: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  emptyWrap: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  activityList: { gap: spacing.sm },
  activityCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  activityTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  activityTime: { ...typography.caption, color: colors.textSecondary },
  activityDesc: { ...typography.bodySmall, color: colors.textPrimary, marginTop: spacing.xs },
  activityActor: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
});
