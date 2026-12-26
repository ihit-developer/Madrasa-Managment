import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { CustomButton } from '@/components/forms/CustomButton';
import { CustomInput } from '@/components/forms/CustomInput';
import { api, ApiError } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { colors } from '@/constants/colors';
import { spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';

export default function ChangePasswordScreen() {
  const logout = useAuthStore((s) => s.logout);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleChange = async () => {
    setError(null);
    setSuccess(null);
    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('All password fields are required.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post<{ success: boolean; message: string }>('/auth/change-password', {
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setSuccess(res.message);
      await logout();
      router.replace('/(auth)/login');
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer padded={false} scrollable>
      <CustomHeader title="Change Password" showBack onBackPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <View style={styles.content}>
        {error ? <ErrorMessage message={error} /> : null}
        {success ? <Text style={styles.success}>{success}</Text> : null}
        <CustomInput
          label="Current Password"
          placeholder="Enter current password"
          secureTextEntry
          value={currentPassword}
          onChangeText={setCurrentPassword}
        />
        <CustomInput
          label="New Password"
          placeholder="Minimum 8 characters"
          secureTextEntry
          value={newPassword}
          onChangeText={setNewPassword}
        />
        <CustomInput
          label="Confirm New Password"
          placeholder="Re-enter new password"
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />
        <CustomButton title="Update Password" loading={loading} onPress={handleChange} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.sm },
  success: { ...typography.bodySmall, color: colors.success, fontWeight: '600' },
});
