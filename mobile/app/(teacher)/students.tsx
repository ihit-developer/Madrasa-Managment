import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckSquare, Eye, Pencil, Search, Square, Trash2, UserPlus, UsersRound } from 'lucide-react-native';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CustomInput } from '@/components/forms/CustomInput';
import { studentManagementApi, StudentRecord } from '@/services/studentManagementApi';
import { ApiError } from '@/services/api';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';

export default function TeacherStudentsScreen() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [program, setProgram] = useState<'all' | 'hifz' | 'nazra' | 'qaida' | 'other'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['teacher', 'students'],
    queryFn: () => studentManagementApi.list(),
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['teacher', 'students'] });
    void queryClient.invalidateQueries({ queryKey: ['teacher', 'overview'] });
    void queryClient.invalidateQueries({ queryKey: ['teacher', 'reports', 'overview'] });
    void queryClient.invalidateQueries({ queryKey: ['teacher', 'fee-reminders', 'dashboard'] });
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => studentManagementApi.remove(id),
    onSuccess: (res, id) => {
      setFeedback(res.message || 'Student deleted.');
      setErrorMsg(null);
      setSelectedIds((prev) => prev.filter((item) => item !== id));
      invalidateAll();
    },
    onError: (err) => {
      setErrorMsg((err as ApiError).message || 'Failed to delete student.');
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) => studentManagementApi.bulkRemove(ids),
    onSuccess: (res) => {
      setFeedback(res.message || 'Selected students deleted.');
      setErrorMsg(null);
      setSelectedIds([]);
      invalidateAll();
    },
    onError: (err) => {
      setErrorMsg((err as ApiError).message || 'Failed to delete selected students.');
    },
  });

  const filtered = useMemo(() => {
    const list = data?.data.students ?? [];
    const q = search.trim().toLowerCase();
    return list.filter((s) => {
      const matchProg = program === 'all' || s.academicProgram === program;
      const matchSearch =
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.fatherName.toLowerCase().includes(q) ||
        s.admissionNumber.toLowerCase().includes(q) ||
        s.guardianDetails.phone.toLowerCase().includes(q);
      return matchProg && matchSearch;
    });
  }, [data, search, program]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((s) => selectedIds.includes(s._id));
  const totalStudents = data?.data.students.length ?? 0;
  const activeStudents = data?.data.students.filter((student) => student.status === 'active').length ?? 0;

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((s) => s._id));
    }
  };

  const confirmDelete = (student: StudentRecord) => {
    if (Platform.OS === 'web') {
      const ok =
        typeof window !== 'undefined' &&
        window.confirm(`Delete ${student.fullName} (${student.admissionNumber})?`);
      if (ok) deleteMutation.mutate(student._id);
      return;
    }
    Alert.alert(
      'Delete Student',
      `Are you sure you want to delete ${student.fullName} (${student.admissionNumber})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(student._id) },
      ],
    );
  };

  const confirmBulkDelete = () => {
    if (selectedIds.length === 0) return;
    if (Platform.OS === 'web') {
      const ok =
        typeof window !== 'undefined' &&
        window.confirm(`Delete ${selectedIds.length} selected student(s)?`);
      if (ok) bulkDeleteMutation.mutate(selectedIds);
      return;
    }
    Alert.alert(
      'Delete Selected Students',
      `Are you sure you want to delete ${selectedIds.length} selected student(s)?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: `Delete (${selectedIds.length})`,
          style: 'destructive',
          onPress: () => bulkDeleteMutation.mutate(selectedIds),
        },
      ],
    );
  };

  return (
    <ScreenContainer padded={false}>
      <CustomHeader
        title="Student Directory"
        subtitle="Manage your students"
        showBack
        onBackPress={() => router.back()}
      />

      <View style={styles.summary}>
        <View style={styles.summaryIcon}>
          <UsersRound size={21} color={colors.primaryDark} strokeWidth={2} />
        </View>
        <View style={styles.summaryCopy}>
          <Text style={styles.summaryTitle}>Student overview</Text>
          <Text style={styles.summaryHint}>Your student records at a glance</Text>
        </View>
        <View style={styles.summaryNumbers}>
          <Text style={styles.summaryCount}>{totalStudents}</Text>
          <Text style={styles.summaryCaption}>total</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryNumbers}>
          <Text style={[styles.summaryCount, styles.activeCount]}>{activeStudents}</Text>
          <Text style={styles.summaryCaption}>active</Text>
        </View>
      </View>

      <View style={styles.filters}>
        <TouchableOpacity
          style={styles.addBtn}
          activeOpacity={0.85}
          onPress={() => router.push('/(teacher)/add-student' as never)}
        >
          <UserPlus size={18} color={colors.textInverse} strokeWidth={2.2} />
          <Text style={styles.addBtnText}>Add New Student</Text>
        </TouchableOpacity>
        {feedback ? <Text style={styles.success}>{feedback}</Text> : null}
        {errorMsg ? (
          <View style={{ marginBottom: spacing.sm }}>
            <ErrorMessage message={errorMsg} />
          </View>
        ) : null}

        <View style={styles.searchWrap}>
          <Search size={18} color={colors.textSecondary} />
          <View style={styles.searchInputContainer}>
            <CustomInput
              placeholder="Search name, admission number, or phone"
              value={search}
              onChangeText={setSearch}
              style={styles.searchInput}
            />
          </View>
        </View>

        <View style={styles.chipRow}>
          {(['all', 'hifz', 'nazra', 'qaida', 'other'] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              onPress={() => setProgram(tab)}
              style={[styles.chip, program === tab && styles.chipActive]}
            >
              <Text style={[styles.chipText, program === tab && styles.chipTextActive]}>
                {tab.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Selection Toolbar */}
        {filtered.length > 0 ? (
          <View style={styles.selectBar}>
            <TouchableOpacity style={styles.selectAllBtn} onPress={toggleSelectAll}>
              {allVisibleSelected ? (
                <CheckSquare size={18} color={colors.primary} />
              ) : (
                <Square size={18} color={colors.textSecondary} />
              )}
              <Text style={styles.selectAllText}>
                {allVisibleSelected ? 'Clear All' : 'Select All'}
              </Text>
            </TouchableOpacity>

            {selectedIds.length > 0 ? (
              <TouchableOpacity
                style={styles.bulkDeleteBtn}
                disabled={bulkDeleteMutation.isPending}
                onPress={confirmBulkDelete}
              >
                <Trash2 size={15} color={colors.textInverse} />
                <Text style={styles.bulkDeleteText}>
                  {bulkDeleteMutation.isPending
                    ? 'Deleting...'
                    : `Delete Selected (${selectedIds.length})`}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
      </View>

      {isLoading ? (
        <LoadingIndicator message="Loading students..." />
      ) : error ? (
        <View style={styles.pad}>
          <ErrorMessage message="Failed to load students." />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          refreshing={isRefetching}
          onRefresh={() => {
            void refetch();
          }}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              title="No students registered"
              description="Add a student to start building your class directory."
            />
          }
          renderItem={({ item }) => {
            const isSelected = selectedIds.includes(item._id);
            return (
              <View style={[styles.card, isSelected && styles.cardSelected]}>
                <View style={styles.cardMain}>
                  <TouchableOpacity
                    onPress={() => toggleSelect(item._id)}
                    style={styles.checkbox}
                    hitSlop={8}
                  >
                    {isSelected ? (
                      <CheckSquare size={22} color={colors.primary} />
                    ) : (
                      <Square size={22} color={colors.textSecondary} />
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={{ flex: 1 }}
                    activeOpacity={0.8}
                    onPress={() => router.push(`/(teacher)/student-detail?id=${item._id}` as never)}
                  >
                    <View style={styles.row}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.name}>{item.fullName}</Text>
                        <Text style={styles.meta}>
                          {item.admissionNumber} • S/O {item.fatherName}
                        </Text>
                      </View>
                      <StatusBadge
                        label={item.status}
                        variant={item.status === 'active' ? 'success' : 'error'}
                      />
                    </View>
                    <Text style={styles.meta}>
                      Program: {item.academicProgram.toUpperCase()}
                      {item.classSection ? ` • ${item.classSection}` : ''}
                    </Text>
                    <Text style={styles.meta}>Guardian: {item.guardianDetails.phone}</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => router.push(`/(teacher)/student-detail?id=${item._id}` as never)}
                  >
                    <Eye size={15} color={colors.primaryDark} />
                    <Text style={styles.actionText}>View</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => router.push(`/(teacher)/student-detail?id=${item._id}` as never)}
                  >
                    <Pencil size={15} color={colors.primary} />
                    <Text style={styles.actionText}>Edit</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionBtn, styles.deleteBtn]}
                    disabled={deleteMutation.isPending}
                    onPress={() => confirmDelete(item)}
                  >
                    <Trash2 size={15} color={colors.error} />
                    <Text style={[styles.actionText, { color: colors.error }]}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  summaryIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.lg,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  summaryCopy: { flex: 1, minWidth: 70 },
  summaryTitle: { ...typography.bodySmall, color: colors.textPrimary, fontWeight: '700' },
  summaryHint: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  summaryNumbers: { minWidth: 34, alignItems: 'center' },
  summaryCount: { ...typography.h3, color: colors.textPrimary },
  activeCount: { color: colors.success },
  summaryCaption: { ...typography.caption, color: colors.textSecondary, fontSize: 10 },
  summaryDivider: { width: 1, height: 30, backgroundColor: colors.border, marginHorizontal: spacing.sm },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingLeft: spacing.md,
    marginBottom: spacing.md,
  },
  searchInputContainer: { flex: 1, minWidth: 0 },
  searchInput: {
    width: '100%',
    marginBottom: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    paddingLeft: 0,
    color: colors.textPrimary,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: radius.xl,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  addBtnText: {
    ...typography.button,
    color: colors.textInverse,
  },
  filters: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: 0 },
  success: {
    ...typography.bodySmall,
    color: colors.success,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  chipRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.caption, color: colors.textSecondary },
  chipTextActive: { color: colors.textInverse },
  selectBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: '#F1F5F2',
  },
  selectAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  selectAllText: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  bulkDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.error,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.md,
  },
  bulkDeleteText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textInverse,
  },
  pad: { padding: spacing.lg },
  list: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.md, paddingBottom: spacing['3xl'] },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  cardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  cardMain: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  checkbox: {
    marginTop: 2,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  name: { ...typography.h3, color: colors.textPrimary },
  meta: { ...typography.bodySmall, color: colors.textSecondary, marginTop: 2 },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },
  deleteBtn: {
    backgroundColor: colors.errorLight,
  },
  actionText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.primaryDark,
  },
});
