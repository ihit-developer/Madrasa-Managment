import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Pencil, Trash2, UserPlus, X } from 'lucide-react-native';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CustomInput } from '@/components/forms/CustomInput';
import { CustomButton } from '@/components/forms/CustomButton';
import { superAdminApi } from '@/services/superAdminApi';
import { AccountStatus, AuthUser } from '@/types/auth';
import { ApiError } from '@/services/api';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';
import { goBackOrReplace } from '@/utils/navigation';

export default function TeachersListScreen() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Edit Teacher modal state
  const [editing, setEditing] = useState<AuthUser | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['super-admin', 'teachers'],
    queryFn: superAdminApi.getTeachers,
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['super-admin', 'teachers'] });
    void queryClient.invalidateQueries({ queryKey: ['super-admin', 'overview'] });
    void queryClient.invalidateQueries({ queryKey: ['super-admin', 'activities'] });
  };

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: AccountStatus }) =>
      superAdminApi.updateTeacherStatus(id, status),
    onSuccess: (res) => {
      setFeedback(res.message);
      setErrorMsg(null);
      invalidateAll();
    },
    onError: (err) => setErrorMsg((err as ApiError).message || 'Failed to update status.'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, name, email, phone }: { id: string; name: string; email?: string; phone?: string }) =>
      superAdminApi.updateTeacher(id, { name, email, phone }),
    onSuccess: (res) => {
      setFeedback(res.message);
      setEditing(null);
      setEditError(null);
      invalidateAll();
    },
    onError: (err) => setEditError((err as ApiError).message || 'Failed to update teacher.'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => superAdminApi.deleteTeacher(id),
    onSuccess: (res) => {
      setFeedback(res.message);
      setErrorMsg(null);
      invalidateAll();
    },
    onError: (err) => setErrorMsg((err as ApiError).message || 'Failed to delete teacher.'),
  });

  const openEditModal = (teacher: AuthUser) => {
    setEditError(null);
    setEditing(teacher);
    setEditName(teacher.name);
    setEditEmail(teacher.email ?? '');
    setEditPhone(teacher.phone ?? '');
  };

  const handleSaveEdit = () => {
    if (!editing) return;
    if (!editName.trim()) {
      setEditError('Teacher name is required.');
      return;
    }
    updateMutation.mutate({
      id: editing.id,
      name: editName.trim(),
      email: editEmail.trim() || undefined,
      phone: editPhone.trim() || undefined,
    });
  };

  const confirmDelete = (teacher: AuthUser) => {
    if (Platform.OS === 'web') {
      const ok =
        typeof window !== 'undefined' &&
        window.confirm(`Delete teacher ${teacher.name} (@${teacher.username})?`);
      if (ok) deleteMutation.mutate(teacher.id);
      return;
    }
    Alert.alert(
      'Delete Teacher',
      `Are you sure you want to delete ${teacher.name} (@${teacher.username})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(teacher.id) },
      ],
    );
  };

  const filtered = useMemo(() => {
    const list = data?.data.teachers ?? [];
    return list.filter((t) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' ? t.status === 'active' : t.status !== 'active');
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.username.toLowerCase().includes(q) ||
        (t.email?.toLowerCase().includes(q) ?? false);
      return matchesStatus && matchesQuery;
    });
  }, [data, search, statusFilter]);

  return (
    <ScreenContainer padded={false}>
      <CustomHeader
        title="Teacher Management"
        subtitle={`${filtered.length} teacher(s)`}
        showBack
        onBackPress={() => goBackOrReplace('/(super-admin)')}
      />

      <View style={styles.filters}>
        <TouchableOpacity
          style={styles.addBtn}
          activeOpacity={0.85}
          onPress={() => router.push('/(super-admin)/create-teacher')}
        >
          <UserPlus size={18} color={colors.textInverse} strokeWidth={2.2} />
          <Text style={styles.addBtnText}>Add New Teacher</Text>
        </TouchableOpacity>

        {feedback ? <Text style={styles.success}>{feedback}</Text> : null}
        {errorMsg ? (
          <View style={{ marginBottom: spacing.sm }}>
            <ErrorMessage message={errorMsg} />
          </View>
        ) : null}

        <CustomInput
          placeholder="Search by name, username, or email..."
          value={search}
          onChangeText={setSearch}
          style={{ marginBottom: -spacing.sm }}
        />
        <View style={styles.chipRow}>
          {(['all', 'active', 'inactive'] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              onPress={() => setStatusFilter(tab)}
              style={[styles.chip, statusFilter === tab && styles.chipActive]}
            >
              <Text style={[styles.chipText, statusFilter === tab && styles.chipTextActive]}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {isLoading ? (
        <LoadingIndicator message="Loading teachers..." />
      ) : error ? (
        <View style={styles.pad}>
          <ErrorMessage message="Failed to load teacher accounts." />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          refreshing={isRefetching}
          onRefresh={() => {
            void refetch();
          }}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              title="No teachers found"
              description="Tap Add New Teacher above to create a teacher account."
            />
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => router.push(`/(super-admin)/teacher-detail?id=${item.id}` as never)}
              >
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{item.name}</Text>
                    <Text style={styles.meta}>
                      @{item.username}
                      {item.teacherId ? ` • ${item.teacherId}` : ''}
                    </Text>
                  </View>
                  <StatusBadge
                    label={item.status}
                    variant={item.status === 'active' ? 'success' : 'error'}
                  />
                </View>
                {item.email ? <Text style={styles.meta}>{item.email}</Text> : null}
                {item.phone ? <Text style={styles.meta}>{item.phone}</Text> : null}
              </TouchableOpacity>

              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => router.push(`/(super-admin)/teacher-detail?id=${item.id}` as never)}
                >
                  <Eye size={14} color={colors.primaryDark} />
                  <Text style={styles.actionText}>View</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => openEditModal(item)}
                >
                  <Pencil size={14} color={colors.primary} />
                  <Text style={styles.actionText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() =>
                    statusMutation.mutate({
                      id: item.id,
                      status: item.status === 'active' ? 'inactive' : 'active',
                    })
                  }
                >
                  <Text style={styles.actionText}>
                    {item.status === 'active' ? 'Deactivate' : 'Activate'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.deleteBtn]}
                  onPress={() => confirmDelete(item)}
                >
                  <Trash2 size={14} color={colors.error} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      {/* Edit Teacher Modal */}
      <Modal
        visible={Boolean(editing)}
        transparent
        animationType="fade"
        onRequestClose={() => setEditing(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setEditing(null)} />
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Teacher</Text>
              <TouchableOpacity onPress={() => setEditing(null)} hitSlop={8}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {editError ? (
              <View style={{ marginBottom: spacing.sm }}>
                <ErrorMessage message={editError} />
              </View>
            ) : null}

            <CustomInput label="Full Name *" value={editName} onChangeText={setEditName} />
            <CustomInput
              label="Email"
              value={editEmail}
              onChangeText={setEditEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <CustomInput
              label="Phone"
              value={editPhone}
              onChangeText={setEditPhone}
              keyboardType="phone-pad"
            />

            <View style={styles.modalActions}>
              <CustomButton
                title="Cancel"
                variant="outline"
                fullWidth={false}
                style={{ flex: 1 }}
                onPress={() => setEditing(null)}
              />
              <CustomButton
                title="Save Changes"
                fullWidth={false}
                loading={updateMutation.isPending}
                style={{ flex: 1.5 }}
                onPress={handleSaveEdit}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  filters: { padding: spacing.lg, paddingBottom: 0 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: radius.lg,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  addBtnText: { ...typography.button, color: colors.textInverse },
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
  pad: { padding: spacing.lg },
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing['3xl'] },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  name: { ...typography.h3, color: colors.textPrimary },
  meta: { ...typography.bodySmall, color: colors.textSecondary, marginTop: 2 },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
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
    gap: 4,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },
  deleteBtn: { flex: 0.45, backgroundColor: colors.errorLight },
  actionText: { ...typography.caption, fontWeight: '600', color: colors.primaryDark },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: { ...typography.h3, color: colors.textPrimary },
  modalActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
});
