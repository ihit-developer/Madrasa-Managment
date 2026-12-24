import React, { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { CalendarCheck2 } from 'lucide-react-native';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CalendarDatePicker } from '@/components/forms/CalendarDatePicker';
import { studentApi } from '@/services/studentApi';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';

const toIsoDate = (d: Date | string) => {
  const date = typeof d === 'string' ? new Date(d) : d;
  return date.toISOString().slice(0, 10);
};

export default function StudentAttendanceScreen() {
  const [selectedDate, setSelectedDate] = useState<string>('');

  const attendanceQuery = useQuery({
    queryKey: ['student', 'attendance'],
    queryFn: async () => (await studentApi.getAttendance()).data ?? null,
  });

  const data = attendanceQuery.data;
  const records = data?.records ?? [];

  const filteredRecords = useMemo(() => {
    if (!selectedDate) return records;
    return records.filter((r) => toIsoDate(r.attendanceDate) === selectedDate);
  }, [records, selectedDate]);

  return (
    <ScreenContainer padded={false}>
      <CustomHeader title="My Attendance" showBack />
      {attendanceQuery.isLoading ? (
        <LoadingIndicator />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={attendanceQuery.isRefetching}
              onRefresh={() => void attendanceQuery.refetch()}
            />
          }
        >
          {/* Summary */}
          <View style={styles.summaryGrid}>
            <View style={[styles.sumCard, { backgroundColor: colors.primaryDark }]}>
              <Text style={styles.sumLabelLight}>Attendance</Text>
              <Text style={styles.sumValueLight}>{data?.percentage ?? 0}%</Text>
            </View>
            <View style={styles.sumCard}>
              <Text style={styles.sumLabel}>Present</Text>
              <Text style={[styles.sumValue, { color: colors.success }]}>{data?.present ?? 0}</Text>
            </View>
            <View style={styles.sumCard}>
              <Text style={styles.sumLabel}>Absent</Text>
              <Text style={[styles.sumValue, { color: colors.error }]}>{data?.absent ?? 0}</Text>
            </View>
            <View style={styles.sumCard}>
              <Text style={styles.sumLabel}>Late/Leave</Text>
              <Text style={[styles.sumValue, { color: colors.warning }]}>
                {(data?.late ?? 0) + (data?.leave ?? 0)}
              </Text>
            </View>
          </View>

          {/* Calendar Date Filter */}
          <View style={styles.filterCard}>
            <View style={styles.filterHeader}>
              <Text style={styles.filterTitle}>Check Attendance by Date</Text>
              {selectedDate ? (
                <TouchableOpacity onPress={() => setSelectedDate('')}>
                  <Text style={styles.clearLink}>Show All</Text>
                </TouchableOpacity>
              ) : null}
            </View>
            <CalendarDatePicker
              value={selectedDate || toIsoDate(new Date())}
              onChange={(iso) => setSelectedDate(iso)}
            />
          </View>

          {/* Records */}
          <Text style={styles.sectionTitle}>
            {selectedDate ? `Attendance on ${selectedDate}` : 'Attendance History'}
          </Text>
          {!filteredRecords.length ? (
            <EmptyState
              icon={<CalendarCheck2 size={28} color={colors.primary} />}
              title={selectedDate ? 'No Record for Selected Date' : 'No Attendance Records'}
              description={
                selectedDate
                  ? 'No attendance was marked on this date.'
                  : 'Your daily attendance records will appear here.'
              }
            />
          ) : (
            filteredRecords.map((rec) => {
              const badgeStatus =
                rec.status === 'present'
                  ? 'paid'
                  : rec.status === 'absent'
                    ? 'error'
                    : 'partial';
              return (
                <View key={rec._id} style={styles.recordCard}>
                  <View>
                    <Text style={styles.recordDate}>
                      {new Date(rec.attendanceDate).toLocaleDateString('en-GB', {
                        weekday: 'short',
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </Text>
                    {rec.remarks ? (
                      <Text style={styles.recordRemarks}>{rec.remarks}</Text>
                    ) : null}
                  </View>
                  <StatusBadge
                    status={badgeStatus}
                    label={rec.status.charAt(0).toUpperCase() + rec.status.slice(1)}
                  />
                </View>
              );
            })
          )}
        </ScrollView>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxxl },
  summaryGrid: { flexDirection: 'row', gap: spacing.xs },
  sumCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  sumLabelLight: { ...typography.caption, color: colors.primaryLight, fontSize: 11 },
  sumValueLight: { ...typography.h3, color: colors.textInverse, marginTop: 2 },
  sumLabel: { ...typography.caption, color: colors.textSecondary, fontSize: 11 },
  sumValue: { ...typography.h3, color: colors.textPrimary, marginTop: 2 },
  filterCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs,
    ...shadows.sm,
  },
  filterHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  filterTitle: { ...typography.bodySmall, fontWeight: '700', color: colors.textPrimary },
  clearLink: { ...typography.caption, color: colors.primary, fontWeight: '700' },
  sectionTitle: { ...typography.h3, color: colors.textPrimary, marginTop: spacing.xs },
  recordCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...shadows.sm,
  },
  recordDate: { ...typography.body, fontWeight: '600', color: colors.textPrimary },
  recordRemarks: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
});
