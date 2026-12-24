import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  CheckCircle2,
  FileSpreadsheet,
  Lock,
  Phone,
  User,
  UserPlus,
  Users,
} from 'lucide-react-native';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { CustomInput } from '@/components/forms/CustomInput';
import { CustomButton } from '@/components/forms/CustomButton';
import {
  AcademicProgram,
  CreateStudentPayload,
  studentManagementApi,
} from '@/services/studentManagementApi';
import { ApiError } from '@/services/api';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';

const SAMPLE_BULK = `Ali Khan, Ahmed Khan, male, hifz, Morning A, Ahmed Khan, 03001234567
Fatima Bibi, Umar Farooq, female, nazra, Morning B, Umar Farooq, 03017654321
Hassan Raza, Bilal Raza, male, qaida, Evening A, Bilal Raza, 03029876543`;

const PROGRAMS: Array<{ key: AcademicProgram; label: string }> = [
  { key: 'qaida', label: 'Qaida' },
  { key: 'nazra', label: 'Nazra' },
  { key: 'hifz', label: 'Hifz' },
  { key: 'other', label: 'Other' },
];

const parseBulkLines = (text: string): CreateStudentPayload[] => {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => {
      const cols = line.split(',').map((c) => c.trim());
      const [
        fullName = '',
        fatherName = '',
        rawGender = 'male',
        rawProgram = 'qaida',
        classSection = '',
        guardianName = '',
        guardianPhone = '',
      ] = cols;

      const gender: 'male' | 'female' = rawGender.toLowerCase() === 'female' ? 'female' : 'male';
      const p = rawProgram.toLowerCase();
      const academicProgram: AcademicProgram =
        p === 'hifz' || p === 'nazra' || p === 'qaida' ? p : 'other';

      return {
        fullName,
        fatherName,
        gender,
        academicProgram,
        classSection: classSection || undefined,
        guardianName: guardianName || fatherName,
        guardianPhone,
      };
    })
    .filter((s) => Boolean(s.fullName && s.fatherName && s.guardianPhone));
};

export default function AddStudentScreen() {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<'single' | 'bulk'>('single');

  const [fullName, setFullName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [academicProgram, setAcademicProgram] = useState<AcademicProgram>('qaida');
  const [classSection, setClassSection] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');

  // Optional Student Login Account
  const [loginEmail, setLoginEmail] = useState('');
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [bulkText, setBulkText] = useState('');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const parsedBulk = useMemo(() => parseBulkLines(bulkText), [bulkText]);

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['teacher', 'students'] });
    void queryClient.invalidateQueries({ queryKey: ['teacher', 'overview'] });
    void queryClient.invalidateQueries({ queryKey: ['teacher', 'reports', 'overview'] });
    void queryClient.invalidateQueries({ queryKey: ['teacher', 'fee-reminders', 'dashboard'] });
  };

  const createMutation = useMutation({
    mutationFn: studentManagementApi.create,
    onSuccess: () => {
      invalidateAll();
      router.back();
    },
    onError: (err) => setError((err as ApiError).message || 'Failed to register student.'),
  });

  const bulkMutation = useMutation({
    mutationFn: studentManagementApi.bulkCreate,
    onSuccess: (res) => {
      setSuccessMsg(res.message);
      setError(null);
      setBulkText('');
      invalidateAll();
    },
    onError: (err) => setError((err as ApiError).message || 'Failed to bulk register students.'),
  });

  const handleSingleSubmit = () => {
    setError(null);
    setSuccessMsg(null);
    if (!fullName.trim() || !fatherName.trim() || !guardianName.trim() || !guardianPhone.trim()) {
      setError('Full name, father name, guardian name, and guardian phone are required.');
      return;
    }
    const wantsLogin = Boolean(loginEmail.trim() || loginUsername.trim() || loginPassword);
    if (wantsLogin && loginPassword.length < 8) {
      setError('Student login password must be at least 8 characters.');
      return;
    }
    createMutation.mutate({
      fullName: fullName.trim(),
      fatherName: fatherName.trim(),
      gender,
      academicProgram,
      classSection: classSection.trim() || undefined,
      phone: phone.trim() || undefined,
      address: address.trim() || undefined,
      guardianName: guardianName.trim(),
      guardianPhone: guardianPhone.trim(),
      loginEmail: loginEmail.trim() || undefined,
      loginUsername: loginUsername.trim() || undefined,
      loginPassword: loginPassword || undefined,
    });
  };

  const handleBulkSubmit = () => {
    setError(null);
    setSuccessMsg(null);
    if (parsedBulk.length === 0) {
      setError('No valid rows found. Follow the comma-separated format shown below.');
      return;
    }
    bulkMutation.mutate(parsedBulk);
  };

  return (
    <ScreenContainer padded={false} scrollable contentContainerStyle={styles.scrollContent}>
      <CustomHeader
        title="Register Students"
        subtitle={mode === 'single' ? 'New Admission Form' : '1-Click Bulk Import'}
        showBack
        onBackPress={() => router.back()}
      />

      <View style={styles.body}>
        {/* Mode Switcher */}
        <View style={styles.segmented}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              setMode('single');
              setError(null);
              setSuccessMsg(null);
            }}
            style={[styles.segBtn, mode === 'single' && styles.segBtnActive]}
          >
            <UserPlus size={16} color={mode === 'single' ? colors.textInverse : colors.textSecondary} />
            <Text style={[styles.segText, mode === 'single' && styles.segTextActive]}>
              Single Student
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              setMode('bulk');
              setError(null);
              setSuccessMsg(null);
            }}
            style={[styles.segBtn, mode === 'bulk' && styles.segBtnActive]}
          >
            <FileSpreadsheet size={16} color={mode === 'bulk' ? colors.textInverse : colors.textSecondary} />
            <Text style={[styles.segText, mode === 'bulk' && styles.segTextActive]}>
              Bulk Import
            </Text>
          </TouchableOpacity>
        </View>

        {error ? <ErrorMessage message={error} /> : null}
        {successMsg ? (
          <View style={styles.successBox}>
            <CheckCircle2 size={16} color={colors.success} />
            <Text style={styles.successText}>{successMsg}</Text>
          </View>
        ) : null}

        {mode === 'bulk' ? (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.iconBadge}>
                <Users size={16} color={colors.primaryDark} />
              </View>
              <Text style={styles.cardTitle}>Paste Student List</Text>
            </View>

            <View style={styles.formatBox}>
              <Text style={styles.formatLabel}>Required format (1 student per line):</Text>
              <Text style={styles.formatCode}>
                Name, Father, male/female, hifz/nazra/qaida, Class, Guardian Name, Guardian Phone
              </Text>
            </View>

            <CustomInput
              label={`Rows (${parsedBulk.length} valid ready)`}
              placeholder="Paste comma-separated student rows here..."
              value={bulkText}
              onChangeText={setBulkText}
              multiline
              style={styles.bulkInput}
            />

            <TouchableOpacity
              onPress={() => setBulkText(SAMPLE_BULK)}
              style={styles.samplePill}
              activeOpacity={0.75}
            >
              <Text style={styles.sampleText}>Load 3-student example</Text>
            </TouchableOpacity>

            <CustomButton
              title={`Register All (${parsedBulk.length}) Students`}
              loading={bulkMutation.isPending}
              disabled={parsedBulk.length === 0}
              onPress={handleBulkSubmit}
            />
          </View>
        ) : (
          <>
            {/* Section 1: Personal Info */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.iconBadge}>
                  <User size={16} color={colors.primaryDark} />
                </View>
                <Text style={styles.cardTitle}>Personal Information</Text>
              </View>

              <CustomInput
                label="Full Name *"
                value={fullName}
                onChangeText={setFullName}
                placeholder="e.g. Muhammad Ali"
              />
              <CustomInput
                label="Father's Name *"
                value={fatherName}
                onChangeText={setFatherName}
                placeholder="e.g. Ahmed Khan"
              />

              <Text style={styles.fieldLabel}>Gender *</Text>
              <View style={styles.chipRow}>
                {(['male', 'female'] as const).map((g) => (
                  <TouchableOpacity
                    key={g}
                    activeOpacity={0.8}
                    onPress={() => setGender(g)}
                    style={[styles.chip, gender === g && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, gender === g && styles.chipTextActive]}>
                      {g === 'male' ? 'Male' : 'Female'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <CustomInput
                label="Student Phone (optional)"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="0300-0000000"
              />
              <CustomInput
                label="Address (optional)"
                value={address}
                onChangeText={setAddress}
                placeholder="Street, Area, City"
              />
            </View>

            {/* Section 2: Academic Program */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.iconBadge}>
                  <BookOpen size={16} color={colors.primaryDark} />
                </View>
                <Text style={styles.cardTitle}>Academic Program</Text>
              </View>

              <Text style={styles.fieldLabel}>Select Category *</Text>
              <View style={styles.chipRow}>
                {PROGRAMS.map((p) => (
                  <TouchableOpacity
                    key={p.key}
                    activeOpacity={0.8}
                    onPress={() => setAcademicProgram(p.key)}
                    style={[styles.chip, academicProgram === p.key && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        academicProgram === p.key && styles.chipTextActive,
                      ]}
                    >
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <CustomInput
                label="Class / Section (optional)"
                value={classSection}
                onChangeText={setClassSection}
                placeholder="e.g. Morning A"
              />
            </View>

            {/* Section 3: Guardian Info */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.iconBadge}>
                  <Phone size={16} color={colors.primaryDark} />
                </View>
                <Text style={styles.cardTitle}>Guardian Information</Text>
              </View>

              <CustomInput
                label="Guardian Name *"
                value={guardianName}
                onChangeText={setGuardianName}
                placeholder="e.g. Ahmed Khan"
              />
              <CustomInput
                label="Guardian Phone *"
                value={guardianPhone}
                onChangeText={setGuardianPhone}
                keyboardType="phone-pad"
                placeholder="0300-1234567"
              />
            </View>

            {/* Section 4: Optional Student Login Account */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.iconBadge}>
                  <Lock size={16} color={colors.primaryDark} />
                </View>
                <Text style={styles.cardTitle}>Student Login Account (Optional)</Text>
              </View>

              <CustomInput
                label="Email (optional)"
                value={loginEmail}
                onChangeText={setLoginEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="e.g. ali@student.madrasa.com"
              />
              <CustomInput
                label="Username (optional)"
                value={loginUsername}
                onChangeText={setLoginUsername}
                autoCapitalize="none"
                placeholder="e.g. ali.khan"
              />
              <CustomInput
                label="Password (min 8 chars)"
                value={loginPassword}
                onChangeText={setLoginPassword}
                secureTextEntry
                placeholder="Create login password for student"
              />
            </View>

            <CustomButton
              title="Register Student"
              loading={createMutation.isPending}
              onPress={handleSingleSubmit}
            />
          </>
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: spacing['3xl'] },
  body: { padding: spacing.lg, gap: spacing.md },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  segBtnActive: { backgroundColor: colors.primary },
  segText: { ...typography.bodySmall, fontWeight: '600', color: colors.textSecondary },
  segTextActive: { color: colors.textInverse },
  successBox: {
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { ...typography.h3, color: colors.textPrimary },
  fieldLabel: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  chipTextActive: { color: colors.textInverse },
  formatBox: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  formatLabel: { ...typography.caption, fontWeight: '600', color: colors.textPrimary },
  formatCode: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  bulkInput: { height: 140, textAlignVertical: 'top', paddingTop: spacing.md },
  samplePill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    marginBottom: spacing.md,
  },
  sampleText: { ...typography.caption, color: colors.primaryDark, fontWeight: '600' },
});
