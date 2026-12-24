import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  Bell,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
} from 'lucide-react-native';
import { GlassScreen as ScreenContainer } from '@/components/teacher-glass/Glass';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { GlassHeader as DashboardAppBar } from '@/components/teacher-glass/Glass';
import { WelcomeHeader } from '@/components/navigation/WelcomeHeader';
import { GlassSidebar as SidebarDrawer } from '@/components/teacher-glass/GlassSidebar';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { reportsApi } from '@/services/reportsApi';
import { teacherApi } from '@/services/teacherApi';
import { shadows } from '@/theme';

const formatPkr = (value: number) => `Rs. ${value.toLocaleString('en-PK')}`;

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export default function TeacherDashboardScreen() {
  const now = new Date();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1); // 1–12
  const [pickerYear, setPickerYear] = useState<number>(now.getFullYear());
  const [showAllTime, setShowAllTime] = useState(false);

  const overviewQuery = useQuery({
    queryKey: ['teacher', 'reports', 'overview', showAllTime ? 'all' : `${selectedYear}-${selectedMonth}`],
    queryFn: () =>
      showAllTime
        ? reportsApi.getOverview()
        : reportsApi.getOverview({ year: selectedYear, month: selectedMonth }),
  });

  const shiftMonth = (delta: number) => {
    setShowAllTime(false);
    let m = selectedMonth + delta;
    let y = selectedYear;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setSelectedMonth(m);
    setSelectedYear(y);
  };

  const activitiesQuery = useQuery({
    queryKey: ['teacher', 'recent-activities'],
    queryFn: teacherApi.getRecentActivities,
  });

  const ov = overviewQuery.data?.data;
  const recentActivities = (activitiesQuery.data?.data.activities ?? []).slice(0, 6);

  const totalInvoiced = ov?.fees.totalInvoiced ?? 0;
  const totalCollected = ov?.fees.totalCollected ?? 0;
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
        <WelcomeHeader subtitle="Madrasa Overview" />

        <View style={styles.body}>
          {/* Month / Year Filter Bar */}
          <View style={styles.periodBar}>
            <TouchableOpacity onPress={() => shiftMonth(-1)} style={styles.periodArrow} hitSlop={8}>
              <ChevronLeft size={18} color={colors.primaryDark} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setPickerYear(selectedYear);
                setPickerOpen(true);
              }}
              style={styles.periodCenter}
            >
              <Text style={styles.periodText}>
                {showAllTime ? 'All Time' : `${MONTH_NAMES[selectedMonth - 1]} ${selectedYear}`}{' '}
                ▾
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => shiftMonth(1)} style={styles.periodArrow} hitSlop={8}>
              <ChevronRight size={18} color={colors.primaryDark} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShowAllTime((v) => !v)}
              style={[styles.allTimeChip, showAllTime && styles.allTimeChipActive]}
            >
              <Text style={[styles.allTimeText, showAllTime && styles.allTimeTextActive]}>
                All
              </Text>
            </TouchableOpacity>
          </View>

          {overviewQuery.isLoading ? (
            <LoadingIndicator message="Loading dashboard data..." />
          ) : overviewQuery.error ? (
            <ErrorMessage message="Failed to load overview. Pull down to retry." />
          ) : ov ? (
            <>
              <View style={styles.sectionIntro}>
                <Text style={styles.eyebrow}>FINANCIAL SUMMARY</Text>
                <Text style={styles.sectionTitle}>Fee collection</Text>
              </View>

              {/* Fee collection overview */}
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
                      {formatPkr(ov.fees.totalPending)}
                    </Text>
                  </View>
                  <View style={styles.heroDivider} />
                  <View style={styles.heroFootItem}>
                    <Text style={styles.heroFootLabel}>Students</Text>
                    <Text style={styles.heroFootVal}>{ov.students.active}</Text>
                  </View>
                </View>
              </View>

              {/* Operations Grid */}
              <View style={styles.sectionIntro}>
                <Text style={styles.eyebrow}>YOUR MADRASA</Text>
                <Text style={styles.sectionTitle}>Enrollment & operations</Text>
              </View>
              <View style={styles.grid}>
                <View style={styles.statCard}>
                  <View style={[styles.iconBox, { backgroundColor: colors.primaryLight }]}>
                    <GraduationCap size={18} color={colors.primaryDark} />
                  </View>
                  <Text style={styles.statValue}>{ov.students.total}</Text>
                  <Text style={styles.statLabel}>Total Students</Text>
                  <Text style={styles.statSub}>{ov.students.active} active</Text>
                </View>

                <View style={styles.statCard}>
                  <View style={[styles.iconBox, { backgroundColor: colors.primaryLight }]}>
                    <CalendarCheck size={18} color={colors.primaryDark} />
                  </View>
                  <Text style={styles.statValue}>{ov.attendance.totalRecords}</Text>
                  <Text style={styles.statLabel}>Attendance Logs</Text>
                  <Text style={styles.statSub}>Daily records</Text>
                </View>

                <View style={styles.statCard}>
                  <View style={[styles.iconBox, { backgroundColor: colors.primaryLight }]}>
                    <Bell size={18} color={colors.primaryDark} />
                  </View>
                  <Text style={styles.statValue}>{ov.announcements.total}</Text>
                  <Text style={styles.statLabel}>Announcements</Text>
                  <Text style={styles.statSub}>Published & drafts</Text>
                </View>
              </View>
            </>
          ) : null}

          {/* Recent Activity */}
          <View style={styles.sectionHeaderRow}>
            <Activity size={17} color={colors.primaryDark} />
            <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>Recent Activity</Text>
          </View>

          {recentActivities.length === 0 ? (
            <View style={styles.emptyWrap}>
              <EmptyState
                title="No recent activity"
                description="Use the menu icon at the top-left to access all Madrasa modules."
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
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
      <SidebarDrawer visible={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Month & Year Calendar Picker Modal */}
      <Modal
        visible={pickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setPickerOpen(false)} />
          <View style={styles.pickerCard}>
            <Text style={styles.pickerTitle}>Select Month & Year</Text>

            <View style={styles.yearRow}>
              <TouchableOpacity
                onPress={() => setPickerYear((y) => y - 1)}
                style={styles.periodArrow}
              >
                <ChevronLeft size={18} color={colors.primaryDark} />
              </TouchableOpacity>
              <Text style={styles.yearText}>{pickerYear}</Text>
              <TouchableOpacity
                onPress={() => setPickerYear((y) => y + 1)}
                style={styles.periodArrow}
              >
                <ChevronRight size={18} color={colors.primaryDark} />
              </TouchableOpacity>
            </View>

            <View style={styles.monthGrid}>
              {MONTH_NAMES.map((mName, idx) => {
                const mNum = idx + 1;
                const isSelected =
                  !showAllTime && pickerYear === selectedYear && mNum === selectedMonth;
                return (
                  <TouchableOpacity
                    key={mName}
                    onPress={() => {
                      setSelectedYear(pickerYear);
                      setSelectedMonth(mNum);
                      setShowAllTime(false);
                      setPickerOpen(false);
                    }}
                    style={[styles.monthCell, isSelected && styles.monthCellActive]}
                  >
                    <Text style={[styles.monthCellText, isSelected && styles.monthCellTextActive]}>
                      {mName}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.pickerActions}>
              <TouchableOpacity
                style={styles.pickerSecondaryBtn}
                onPress={() => {
                  setShowAllTime(true);
                  setPickerOpen(false);
                }}
              >
                <Text style={styles.pickerSecondaryText}>All Time</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.pickerCloseBtn}
                onPress={() => setPickerOpen(false)}
              >
                <Text style={styles.pickerCloseText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: {
    padding: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing['3xl'],
    gap: spacing.xs,
  },
  periodBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xs,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  periodArrow: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: '#F1F5F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodCenter: {
    flex: 1,
    alignItems: 'center',
  },
  periodText: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  allTimeChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  allTimeChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  allTimeText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  allTimeTextActive: {
    color: colors.textInverse,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  pickerCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickerTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  yearText: {
    ...typography.h2,
    color: colors.primaryDark,
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  monthCell: {
    width: '30.5%',
    flexGrow: 1,
    paddingVertical: 12,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  monthCellActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  monthCellText: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  monthCellTextActive: {
    color: colors.textInverse,
  },
  pickerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  pickerSecondaryBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
  },
  pickerSecondaryText: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  pickerCloseBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  pickerCloseText: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  heroCard: {
    backgroundColor: '#123F2A',
    borderRadius: radius.xl,
    padding: spacing.xl,
    marginBottom: spacing.xl,
    ...shadows.md,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroLabel: {
    ...typography.caption,
    color: colors.primaryLight,
    letterSpacing: 0.4,
  },
  heroValue: {
    ...typography.h1,
    color: colors.textInverse,
    marginTop: 4,
  },
  heroPill: {
    backgroundColor: 'rgba(212, 175, 55, 0.2)',
    borderWidth: 1,
    borderColor: colors.secondary,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  heroPillText: {
    ...typography.caption,
    color: colors.secondary,
    fontWeight: '700',
  },
  progressTrack: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.16)',
    marginTop: spacing.lg,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.secondary,
    borderRadius: radius.full,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.14)',
  },
  heroFootItem: {
    flex: 1,
    alignItems: 'center',
  },
  heroDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  heroFootLabel: {
    ...typography.caption,
    color: colors.primaryLight,
    fontSize: 11,
  },
  heroFootVal: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.textInverse,
    marginTop: 2,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    letterSpacing: -0.3,
  },
  sectionIntro: {
    marginTop: spacing.sm,
  },
  eyebrow: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
    letterSpacing: 1.1,
    marginBottom: 3,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  statCard: {
    width: '30%',
    flexGrow: 1,
    minWidth: 100,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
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
  statValue: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  statLabel: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: 2,
  },
  statSub: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  financeCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  finRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  finLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  finIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finTitle: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  finSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  finAmount: {
    ...typography.bodySmall,
    fontWeight: '700',
  },
  finDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
  emptyWrap: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  activityList: {
    gap: spacing.sm,
  },
  activityCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  activityTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  activityTime: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  activityDesc: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
});
