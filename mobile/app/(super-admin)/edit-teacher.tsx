import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { CustomInput } from '@/components/forms/CustomInput';
import { CustomButton } from '@/components/forms/CustomButton';
import { superAdminApi } from '@/services/superAdminApi';
import { ApiError } from '@/services/api';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';
import { goBackOrReplace } from '@/utils/navigation';

export default function EditTeacherScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [qualification, setQualification] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [joiningDate, setJoiningDate] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const teacherQuery = useQuery({
    queryKey: ['super-admin', 'teacher', id],
    queryFn: () => superAdminApi.getTeacherById(id),
    enabled: Boolean(id),
  });
  const teacher = teacherQuery.data?.data.teacher;

  useEffect(() => {
    if (!teacher) return;
    setName(teacher.name);
    setEmail(teacher.email ?? '');
    setPhone(teacher.phone ?? '');
    setAddress(teacher.address ?? '');
    setQualification(teacher.qualification ?? '');
    setSpecialization(teacher.specialization ?? '');
    setJoiningDate(teacher.joiningDate ? teacher.joiningDate.slice(0, 10) : '');
  }, [teacher]);

  const updateMutation = useMutation({
    mutationFn: () => superAdminApi.updateTeacher(id, {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      address: address.trim(),
      qualification: qualification.trim(),
      specialization: specialization.trim(),
      joiningDate: joiningDate.trim() ? new Date(joiningDate).toISOString() : undefined,
    }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['super-admin', 'teacher', id] }),
        queryClient.invalidateQueries({ queryKey: ['super-admin', 'teachers'] }),
        queryClient.invalidateQueries({ queryKey: ['super-admin', 'overview'] }),
        queryClient.invalidateQueries({ queryKey: ['super-admin', 'activities'] }),
      ]);
      router.replace(`/(super-admin)/teacher-detail?id=${id}` as never);
    },
    onError: (err) => setFormError((err as ApiError).message || 'Could not update teacher details.'),
  });

  const save = () => {
    setFormError(null);
    if (name.trim().length < 2) {
      setFormError('Enter a teacher name with at least two characters.');
      return;
    }
    if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setFormError('Enter a valid email address.');
      return;
    }
    if (joiningDate.trim() && Number.isNaN(new Date(joiningDate).getTime())) {
      setFormError('Enter a valid joining date.');
      return;
    }
    updateMutation.mutate();
  };

  return (
    <ScreenContainer padded={false} scrollable>
      <CustomHeader title="Edit Teacher" subtitle={teacher ? `@${teacher.username}` : undefined} showBack onBackPress={() => goBackOrReplace('/(super-admin)/teachers')} />
      {teacherQuery.isLoading ? (
        <LoadingIndicator message="Loading teacher profile..." />
      ) : teacherQuery.error || !teacher ? (
        <View style={styles.pad}><ErrorMessage message="Could not load this teacher profile." /></View>
      ) : (
        <View style={styles.content}>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Profile details</Text>
            <Text style={styles.helper}>Update contact information and teaching profile.</Text>
            {formError ? <ErrorMessage message={formError} /> : null}
            <CustomInput label="Full name *" value={name} onChangeText={setName} />
            <CustomInput label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
            <CustomInput label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <CustomInput label="Address" value={address} onChangeText={setAddress} />
            <CustomInput label="Qualification" value={qualification} onChangeText={setQualification} />
            <CustomInput label="Specialization" value={specialization} onChangeText={setSpecialization} />
            <CustomInput label="Joining date (YYYY-MM-DD)" value={joiningDate} onChangeText={setJoiningDate} placeholder="2026-01-15" />
            <CustomButton title="Save teacher details" loading={updateMutation.isPending} onPress={save} />
          </View>
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  pad: { padding: spacing.lg },
  content: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, ...shadows.sm },
  sectionTitle: { ...typography.h3, color: colors.textPrimary },
  helper: { ...typography.caption, color: colors.textSecondary, marginTop: 3, marginBottom: spacing.md },
});
