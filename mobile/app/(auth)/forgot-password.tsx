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

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    setSubmitted(null);
    if (!email.trim()) {
      setError('Please enter your registered email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post<{ success: boolean; message: string }>('/auth/forgot-password', {
        email: email.trim(),
      });
      setSubmitted(res.message);
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer padded={false}>
      <CustomHeader title="Forgot Password" showBack onBackPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <View style={styles.content}>
        <Text style={styles.desc}>
          Enter your registered email address. If an active account exists, you will receive a
          secure reset token.
        </Text>
        {error ? <ErrorMessage message={error} /> : null}
        {submitted ? <Text style={styles.success}>{submitted}</Text> : null}
        <View style={styles.field}>
          <CustomInput
            label="Email Address"
            placeholder="name@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
        </View>
        <CustomButton title="Send Reset Instructions" loading={loading} onPress={handleSubmit} />
        <View style={styles.alt}>
          <CustomButton
            title="Have a Reset Token?"
            variant="ghost"
            onPress={() => router.push('/(auth)/reset-password')}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  desc: { ...typography.bodySmall, color: colors.textSecondary },
  success: { ...typography.bodySmall, color: colors.success, fontWeight: '600' },
  field: { marginTop: spacing.sm },
  alt: { marginTop: spacing.sm },
});
