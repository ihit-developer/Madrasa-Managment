import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Pencil, Search } from 'lucide-react-native';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CalendarDatePicker } from '@/components/forms/CalendarDatePicker';
import { CustomButton } from '@/components/forms/CustomButton';
import { CustomInput } from '@/components/forms/CustomInput';
import { attendanceApi, AttendanceStatus } from '@/services/attendanceApi';
import { studentManagementApi } from '@/services/studentManagementApi';
import { ApiError } from '@/services/api';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';

type CategoryFilter = 'all' | 'hifz' | 'nazra' | 'qaida' | 'other';

const CATEGORY_FILTERS: Array<{ key: CategoryFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'hifz', label: 'Hifz' },
  { key: 'nazra', label: 'Nazra' },
  { key: 'qaida', label: 'Qaida' },
  { key: 'other', label: 'Other' },
];

const STATUS_OPTIONS: Array<{ key: AttendanceStatus; label: string; color: string }> = [
  { key: 'present', label: 'P', color: colors.success },
  { key: 'absent', label: 'A', color: colors.error },
  { key: 'late', label: 'L', color: colors.warning },
  { key: 'leave', label: 'LV', color: colors.textSecondary },
];

const STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: 'Present',
  absent: 'Absent',
  late: 'Late',
  leave: 'Leave',
};

export default function TeacherAttendanceScreen() {
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [search, setSearch] = useState('');
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({});
  const [isEditing, setIsEditing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const studentsQuery = useQuery({
    queryKey: ['teacher', 'students', 'active'],
    queryFn: () => studentManagementApi.list({ status: 'active' }),
  });

  const dailyQuery = useQuery({
    queryKey: ['teacher', 'attendance', selectedDate],
    queryFn: () => attendanceApi.getDaily(selectedDate),
  });

  const allActiveStudents = studentsQuery.data?.data.students ?? [];

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return allActiveStudents.filter((student) => {
      const matchesCategory = category === 'all' || student.academicProgram === category;
      const matchesSearch = !query || [
        student.fullName,
        student.fatherName,
        student.admissionNumber,
        student.guardianDetails.name,
        student.guardianDetails.phone,
      ]
        .some((value) => value.toLowerCase().includes(query));
      return matchesCategory && matchesSearch;
    });
  }, [allActiveStudents, category, search]);

  const savedRecords = dailyQuery.data?.data.records ?? [];
  const hasSavedAttendance = savedRecords.length > 0;
  const editMode = isEditing || !hasSavedAttendance;

  const mergedMarks = useMemo(() => {
    const map: Record<string, AttendanceStatus> = {};
    for (const r of savedRecords) {
      map[r.studentId] = r.status;
    }
    return { ...map, ...marks };
  }, [savedRecords, marks]);

  const summary = useMemo(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    let leave = 0;
    for (const s of filteredStudents) {
      const st = mergedMarks[s._id];
      if (st === 'present') present += 1;
      else if (st === 'absent') absent += 1;
      else if (st === 'late') late += 1;
      else if (st === 'leave') leave += 1;
    }
    const marked = present + absent + late + leave;
    return { present, absent, late, leave, marked, total: filteredStudents.length };
  }, [filteredStudents, mergedMarks]);

  const saveMutation = useMutation({
    mutationFn: attendanceApi.submitBulk,
    onSuccess: (res) => {
      setFeedback(res.message || 'Attendance saved successfully.');
      setFormError(null);
      setMarks({});
      setIsEditing(false);
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'attendance', selectedDate] });
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'reports', 'overview'] });
    },
    onError: (err) => setFormError((err as ApiError).message || 'Failed to save attendance.'),
  });

  const markAllPresent = () => {
    const next: Record<string, AttendanceStatus> = { ...marks };
    for (const s of filteredStudents) next[s._id] = 'present';
    setMarks(next);
  };

  const handleSave = () => {
    setFeedback(null);
    setFormError(null);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(selectedDate.trim())) {
      setFormError('Date must be in YYYY-MM-DD format.');
      return;
    }
    const entries = filteredStudents
      .filter((s) => Boolean(mergedMarks[s._id]))
      .map((s) => ({ studentId: s._id, status: mergedMarks[s._id] }));

    if (entries.length === 0) {
      setFormError('Please mark at least one student before saving.');
      return;
    }
    saveMutation.mutate({ attendanceDate: selectedDate.trim(), entries });
  };

  return (
    <ScreenContainer padded={false}>
      <CustomHeader
        title="Daily Attendance"
        subtitle={`${selectedDate} • Marked ${summary.marked}/${summary.total}`}
        showBack
        onBackPress={() => router.back()}
      />

      <View style={styles.topPanel}>
        {/* Date & Edit Toggle Row */}
        <View style={styles.dateRow}>
          <View style={{ flex: 1 }}>
            <CalendarDatePicker
              value={selectedDate}
              onChange={(val) => {
                setSelectedDate(val);
                setMarks({});
                setIsEditing(false);
                setFeedback(null);
              }}
            />
          </View>
          {hasSavedAttendance && !editMode ? (
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => {
                setFeedback(null);
                setIsEditing(true);
              }}
            >
              <Pencil size={16} color={colors.textInverse} />
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Live Summary Strip */}
        <View style={styles.summaryRow}>
          <View style={styles.sumCard}>
            <Text style={[styles.sumVal, { color: colors.success }]}>{summary.present}</Text>
            <Text style={styles.sumLabel}>Present</Text>
          </View>
          <View style={styles.sumCard}>
            <Text style={[styles.sumVal, { color: colors.error }]}>{summary.absent}</Text>
            <Text style={styles.sumLabel}>Absent</Text>
          </View>
          <View style={styles.sumCard}>
            <Text style={[styles.sumVal, { color: colors.warning }]}>{summary.late}</Text>
            <Text style={styles.sumLabel}>Late</Text>
          </View>
          <View style={styles.sumCard}>
            <Text style={[styles.sumVal, { color: colors.textSecondary }]}>{summary.leave}</Text>
            <Text style={styles.sumLabel}>Leave</Text>
          </View>
        </View>

        {/* Category Chips */}
        <View style={styles.chipRow}>
          {CATEGORY_FILTERS.map((c) => (
            <TouchableOpacity
              key={c.key}
              onPress={() => setCategory(c.key)}
              style={[styles.chip, category === c.key && styles.chipActive]}
            >
              <Text style={[styles.chipText, category === c.key && styles.chipTextActive]}>
                {c.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.searchWrap}>
          <Search size={18} color={colors.textSecondary} />
          <View style={styles.searchInputContainer}>
            <CustomInput
              placeholder="Search name or admission number"
              value={search}
              onChangeText={setSearch}
              style={styles.searchInput}
            />
          </View>
        </View>
        <Text style={styles.resultCount}>
          Showing {filteredStudents.length} of {allActiveStudents.length} active students
        </Text>

        {/* Action Toolbar */}
        {editMode ? (
          <View style={styles.toolbar}>
            <CustomButton
              title="Mark All Present"
              variant="secondary"
              fullWidth={false}
              style={{ flex: 1, height: 38 }}
              onPress={markAllPresent}
            />
            {hasSavedAttendance ? (
              <CustomButton
                title="Cancel"
                variant="outline"
                fullWidth={false}
                style={{ height: 38, paddingHorizontal: spacing.md }}
                onPress={() => {
                  setMarks({});
                  setIsEditing(false);
                }}
              />
            ) : null}
            <CustomButton
              title="Save"
              fullWidth={false}
              loading={saveMutation.isPending}
              style={{ height: 38, paddingHorizontal: spacing.lg }}
              onPress={handleSave}
            />
          </View>
        ) : null}

        {feedback ? (
          <View style={styles.successBanner}>
            <CheckCircle2 size={16} color={colors.success} />
            <Text style={styles.successText}>{feedback}</Text>
          </View>
        ) : null}
        {formError ? <ErrorMessage message={formError} /> : null}
      </View>

      {studentsQuery.isLoading || dailyQuery.isLoading ? (
        <LoadingIndicator message="Loading attendance..." />
      ) : (
        <FlatList
          data={filteredStudents}
          keyExtractor={(item) => item._id}
          refreshing={dailyQuery.isRefetching || studentsQuery.isRefetching}
          onRefresh={() => {
            void dailyQuery.refetch();
            void studentsQuery.refetch();
          }}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              title="No matching students"
              description="Try another name, admission number, guardian phone, or category."
            />
          }
          renderItem={({ item }) => {
            const current = mergedMarks[item._id];
            return (
              <View style={styles.card}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.fullName}</Text>
                  <Text style={styles.meta}>
                    {item.admissionNumber} • {item.academicProgram.toUpperCase()}
                  </Text>
                </View>

                {editMode ? (
                  <View style={styles.statusRow}>
                    {STATUS_OPTIONS.map((opt) => {
                      const selected = current === opt.key;
                      return (
                        <TouchableOpacity
                          key={opt.key}
                          onPress={() => setMarks((prev) => ({ ...prev, [item._id]: opt.key }))}
                          style={[
                            styles.statusBtn,
                            selected && { backgroundColor: opt.color, borderColor: opt.color },
                          ]}
                        >
                          <Text
                            style={[styles.statusText, selected && { color: colors.textInverse }]}
                          >
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ) : (
                  <StatusBadge
                    label={current ? STATUS_LABELS[current] : 'Unmarked'}
                    variant={
                      current === 'present'
                        ? 'success'
                        : current === 'absent'
                          ? 'error'
                          : current === 'late'
                            ? 'warning'
                            : 'neutral'
                    }
                  />
                )}
              </View>
            );
          }}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topPanel: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.md,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    height: 46,
    borderRadius: radius.lg,
  },
  editBtnText: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.textInverse,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  sumCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  sumVal: { ...typography.h3, color: colors.textPrimary },
  sumLabel: { ...typography.caption, color: colors.textSecondary, fontSize: 11 },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  chipTextActive: { color: colors.textInverse },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.lg, paddingLeft: spacing.md,
  },
  searchInputContainer: { flex: 1, minWidth: 0 },
  searchInput: {
    width: '100%', marginBottom: 0, borderWidth: 0,
    backgroundColor: 'transparent', paddingLeft: 0, color: colors.textPrimary,
  },
  resultCount: { ...typography.caption, color: colors.textSecondary },
  toolbar: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.successLight,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.success,
  },
  successText: { ...typography.caption, color: colors.primaryDark, fontWeight: '600', flex: 1 },
  list: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm, paddingBottom: spacing['3xl'] },
  card: {
    flexDirection: 'column',
    alignItems: 'stretch',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  name: { ...typography.body, fontWeight: '700', color: colors.textPrimary },
  meta: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm, marginTop: spacing.md },
  statusBtn: {
    flex: 1,
    height: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  statusText: { ...typography.caption, fontWeight: '700', color: colors.textPrimary },
});
