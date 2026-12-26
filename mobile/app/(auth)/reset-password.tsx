import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { CustomButton } from '@/components/forms/CustomButton';
import { CustomInput } from '@/components/forms/CustomInput';
import { api, ApiError } from '@/services/api';
import { colors } from '@/constants/colors';
import { spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';

export default function ResetPasswordScreen() {
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleReset = async () => {
    setError(null);
    setSuccess(null);
    if (!token.trim() || !newPassword || !confirmPassword) {
      setError('All fields are required.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post<{ success: boolean; message: string }>('/auth/reset-password', {
        token: token.trim(),
        newPassword,
        confirmPassword,
      });
      setSuccess(res.message);
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer padded={false} scrollable>
      <CustomHeader title="Reset Password" showBack onBackPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <View style={styles.content}>
        {error ? <ErrorMessage message={error} /> : null}
        {success ? <Text style={styles.success}>{success}</Text> : null}
        <CustomInput
          label="Reset Token"
          placeholder="Paste your secure reset token"
          autoCapitalize="none"
          value={token}
          onChangeText={setToken}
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
        <CustomButton title="Reset Password" loading={loading} onPress={handleReset} />
        <CustomButton
          title="Back to Login"
          variant="outline"
          onPress={() => router.replace('/(auth)/login')}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.sm },
  success: { ...typography.bodySmall, color: colors.success, fontWeight: '600' },
});
