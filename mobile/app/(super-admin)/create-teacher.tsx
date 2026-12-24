import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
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

export default function CreateTeacherScreen() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: superAdminApi.createTeacher,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['super-admin', 'teachers'] });
      void queryClient.invalidateQueries({ queryKey: ['super-admin', 'overview'] });
      void queryClient.invalidateQueries({ queryKey: ['super-admin', 'activities'] });
      router.replace('/(super-admin)/teachers');
    },
    onError: (err) => {
      setError((err as ApiError).message || 'Failed to create teacher account.');
    },
  });

  const handleSubmit = () => {
    setError(null);
    if (!name.trim() || !username.trim() || !password) {
      setError('Full name, username, and temporary password are required.');
      return;
    }
    if (password.length < 8) {
      setError('Temporary password must be at least 8 characters long.');
      return;
    }
    createMutation.mutate({
      name: name.trim(),
      username: username.trim().toLowerCase(),
      email: email.trim() || undefined,
      phone: phone.trim() || undefined,
      password,
    });
  };

  return (
    <ScreenContainer padded={false} scrollable>
      <CustomHeader title="Create Teacher Account" showBack onBackPress={() => goBackOrReplace('/(super-admin)/teachers')} />
      <View style={styles.content}>
        <View style={styles.card}>
          <Text style={styles.title}>New teacher profile</Text>
          <Text style={styles.helper}>Create login details and contact information.</Text>
          {error ? <ErrorMessage message={error} /> : null}
          <CustomInput label="Full name *" placeholder="e.g. Qari Muhammad Ali" value={name} onChangeText={setName} />
          <CustomInput label="Username *" placeholder="e.g. qari.ali" autoCapitalize="none" value={username} onChangeText={setUsername} />
          <CustomInput label="Email" placeholder="teacher@madrasa.org" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
          <CustomInput label="Phone number" placeholder="+92 300 0000000" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
          <CustomInput label="Temporary password *" placeholder="Minimum 8 characters" secureTextEntry value={password} onChangeText={setPassword} />
          <CustomButton title="Create teacher account" loading={createMutation.isPending} onPress={handleSubmit} style={styles.submitBtn} />
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, ...shadows.sm },
  title: { ...typography.h3, color: colors.textPrimary },
  helper: { ...typography.caption, color: colors.textSecondary, marginTop: 4, marginBottom: spacing.lg },
  submitBtn: { borderRadius: radius.lg },
});
