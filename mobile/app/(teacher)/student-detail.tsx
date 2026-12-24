import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react-native';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CustomButton } from '@/components/forms/CustomButton';
import { CustomInput } from '@/components/forms/CustomInput';
import {
  AcademicProgram,
  studentManagementApi,
  StudentStatus,
} from '@/services/studentManagementApi';
import { ApiError } from '@/services/api';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';

const PROGRAMS: AcademicProgram[] = ['qaida', 'nazra', 'hifz', 'other'];

export default function StudentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Edit modal state
  const [editOpen, setEditOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [academicProgram, setAcademicProgram] = useState<AcademicProgram>('qaida');
  const [classSection, setClassSection] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['teacher', 'student', id],
    queryFn: () => studentManagementApi.getById(id),
    enabled: Boolean(id),
  });

  const student = data?.data.student;
  const loginEmail = data?.data.loginEmail;

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['teacher', 'student', id] });
    void queryClient.invalidateQueries({ queryKey: ['teacher', 'students'] });
    void queryClient.invalidateQueries({ queryKey: ['teacher', 'overview'] });
    void queryClient.invalidateQueries({ queryKey: ['teacher', 'reports', 'overview'] });
    void queryClient.invalidateQueries({ queryKey: ['teacher', 'fee-reminders', 'dashboard'] });
  };

  const statusMutation = useMutation({
    mutationFn: (status: StudentStatus) => studentManagementApi.updateStatus(id, status),
    onSuccess: (res) => {
      setFeedback(res.message);
      setErrorMsg(null);
      invalidateAll();
    },
    onError: (err) => setErrorMsg((err as ApiError).message || 'Failed to update status.'),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: Parameters<typeof studentManagementApi.update>[1]) =>
      studentManagementApi.update(id, payload),
    onSuccess: (res) => {
      setFeedback(res.message);
      setEditOpen(false);
      setEditError(null);
      invalidateAll();
    },
    onError: (err) => setEditError((err as ApiError).message || 'Failed to update student.'),
  });

  const deleteMutation = useMutation({
    mutationFn: () => studentManagementApi.remove(id),
    onSuccess: () => {
      invalidateAll();
      router.replace('/(teacher)/students');
    },
    onError: (err) => setErrorMsg((err as ApiError).message || 'Failed to delete student.'),
  });

  const grantLoginMutation = useMutation({
    mutationFn: () => studentManagementApi.grantLogin(id),
    onSuccess: (res) => {
      setFeedback(res.message);
      setErrorMsg(null);
      invalidateAll();
    },
    onError: (err) => setErrorMsg((err as ApiError).message || 'Failed to grant login access.'),
  });

  const openEditModal = () => {
    if (!student) return;
    setEditError(null);
    setFullName(student.fullName);
    setFatherName(student.fatherName);
    setAcademicProgram(student.academicProgram);
    setClassSection(student.classSection ?? '');
    setPhone(student.phone ?? '');
    setAddress(student.address ?? '');
    setGuardianName(student.guardianDetails.name);
    setGuardianPhone(student.guardianDetails.phone);
    setEditOpen(true);
  };

  const handleSaveEdit = () => {
    setEditError(null);
    if (!fullName.trim() || !fatherName.trim() || !guardianName.trim() || !guardianPhone.trim()) {
      setEditError('Full name, father name, guardian name, and guardian phone are required.');
      return;
    }
    updateMutation.mutate({
      fullName: fullName.trim(),
      fatherName: fatherName.trim(),
      academicProgram,
      classSection: classSection.trim() || undefined,
      phone: phone.trim() || undefined,
      address: address.trim() || undefined,
      guardianName: guardianName.trim(),
      guardianPhone: guardianPhone.trim(),
    });
  };

  const confirmDelete = () => {
    if (!student) return;
    if (Platform.OS === 'web') {
      const ok = typeof window !== 'undefined' && window.confirm(`Delete ${student.fullName}?`);
      if (ok) deleteMutation.mutate();
      return;
    }
    Alert.alert(
      'Delete Student',
      `Are you sure you want to delete ${student.fullName} (${student.admissionNumber})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate() },
      ],
    );
  };

  return (
    <ScreenContainer padded={false}>
      <CustomHeader title="Student Profile" showBack onBackPress={() => router.back()} />
      {isLoading ? (
        <LoadingIndicator message="Loading student profile..." />
      ) : error || !student ? (
        <View style={styles.pad}>
          <ErrorMessage message="Failed to load student profile." />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {feedback ? (
            <View style={styles.feedbackBox}>
              <Text style={styles.feedbackText}>{feedback}</Text>
            </View>
          ) : null}
          {errorMsg ? <ErrorMessage message={errorMsg} /> : null}

          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.name}>{student.fullName}</Text>
              <StatusBadge
                label={student.status}
                variant={student.status === 'active' ? 'success' : 'error'}
              />
            </View>
            <Text style={styles.meta}>Admission #: {student.admissionNumber}</Text>
            <Text style={styles.meta}>Father: {student.fatherName}</Text>
            <Text style={styles.meta}>Gender: {student.gender}</Text>
            <Text style={styles.meta}>Program: {student.academicProgram.toUpperCase()}</Text>
            {student.classSection ? (
              <Text style={styles.meta}>Class/Section: {student.classSection}</Text>
            ) : null}
            {student.phone ? <Text style={styles.meta}>Phone: {student.phone}</Text> : null}
            {student.address ? <Text style={styles.meta}>Address: {student.address}</Text> : null}
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Guardian Information</Text>
            <Text style={styles.meta}>Name: {student.guardianDetails.name}</Text>
            <Text style={styles.meta}>Relationship: {student.guardianDetails.relationship}</Text>
            <Text style={styles.meta}>Phone: {student.guardianDetails.phone}</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Student Login Access</Text>
            {loginEmail ? (
              <>
                <Text style={styles.meta}>Status: Active</Text>
                <Text style={styles.meta}>Login Email: {loginEmail}</Text>
              </>
            ) : (
              <>
                <Text style={styles.meta}>
                  This student was added before login accounts were enabled.
                </Text>
                <View style={{ marginTop: spacing.md }}>
                  <CustomButton
                    title="Give Login Access"
                    loading={grantLoginMutation.isPending}
                    onPress={() => grantLoginMutation.mutate()}
                  />
                </View>
              </>
            )}
          </View>

          <View style={styles.actions}>
            <CustomButton title="Edit Student" onPress={openEditModal} />
            <CustomButton
              title={student.status === 'active' ? 'Deactivate Student' : 'Activate Student'}
              variant={student.status === 'active' ? 'outline' : 'primary'}
              loading={statusMutation.isPending}
              onPress={() =>
                statusMutation.mutate(student.status === 'active' ? 'inactive' : 'active')
              }
            />
            {student.status !== 'suspended' ? (
              <CustomButton
                title="Suspend Student"
                variant="outline"
                loading={statusMutation.isPending}
                onPress={() => statusMutation.mutate('suspended')}
              />
            ) : null}
            <CustomButton
              title="Delete Student"
              variant="outline"
              loading={deleteMutation.isPending}
              style={styles.deleteBtn}
              onPress={confirmDelete}
            />
          </View>
        </ScrollView>
      )}

      {/* Edit Student Modal */}
      <Modal
        visible={editOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setEditOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setEditOpen(false)} />
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Student</Text>
              <TouchableOpacity onPress={() => setEditOpen(false)} hitSlop={8}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {editError ? (
                <View style={{ marginBottom: spacing.sm }}>
                  <ErrorMessage message={editError} />
                </View>
              ) : null}

              <CustomInput label="Full Name *" value={fullName} onChangeText={setFullName} />
              <CustomInput label="Father's Name *" value={fatherName} onChangeText={setFatherName} />

              <Text style={styles.label}>Academic Program</Text>
              <View style={styles.chipRow}>
                {PROGRAMS.map((p) => (
                  <TouchableOpacity
                    key={p}
                    onPress={() => setAcademicProgram(p)}
                    style={[styles.chip, academicProgram === p && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, academicProgram === p && styles.chipTextActive]}>
                      {p.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <CustomInput label="Class / Section" value={classSection} onChangeText={setClassSection} />
              <CustomInput label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
              <CustomInput label="Address" value={address} onChangeText={setAddress} />
              <CustomInput label="Guardian Name *" value={guardianName} onChangeText={setGuardianName} />
              <CustomInput
                label="Guardian Phone *"
                value={guardianPhone}
                onChangeText={setGuardianPhone}
                keyboardType="phone-pad"
              />

              <View style={styles.modalActions}>
                <CustomButton
                  title="Cancel"
                  variant="outline"
                  fullWidth={false}
                  style={{ flex: 1 }}
                  onPress={() => setEditOpen(false)}
                />
                <CustomButton
                  title="Save Changes"
                  fullWidth={false}
                  loading={updateMutation.isPending}
                  style={{ flex: 1.5 }}
                  onPress={handleSaveEdit}
                />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  pad: { padding: spacing.lg },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing['3xl'] },
  feedbackBox: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  feedbackText: { ...typography.bodySmall, color: colors.primaryDark, fontWeight: '600' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  name: { ...typography.h2, color: colors.textPrimary, flex: 1, marginRight: spacing.sm },
  sectionTitle: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.xs },
  meta: { ...typography.bodySmall, color: colors.textSecondary, marginTop: spacing.xs },
  actions: { gap: spacing.md },
  deleteBtn: { borderColor: colors.error },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  modalCard: {
    maxHeight: '85%',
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
  label: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  chipTextActive: { color: colors.textInverse },
  modalActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
});
