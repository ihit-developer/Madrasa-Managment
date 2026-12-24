import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { CustomInput } from '@/components/forms/CustomInput';
import { CustomButton } from '@/components/forms/CustomButton';
import { settingsApi } from '@/services/settingsApi';
import { ApiError } from '@/services/api';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';

export default function TeacherSettingsScreen() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [dueDay, setDueDay] = useState('10');
  const [language, setLanguage] = useState<'en' | 'ur'>('en');
  const [receiptFooter, setReceiptFooter] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['teacher', 'settings'],
    queryFn: settingsApi.get,
  });

  useEffect(() => {
    const s = data?.data.settings;
    if (s) {
      setName(s.profile.name ?? '');
      setCity(s.profile.city ?? '');
      setContactNumber(s.profile.contactNumber ?? '');
      setDueDay(String(s.feeSettings.defaultDueDay ?? 10));
      setLanguage(s.regionalSettings.language ?? 'en');
      setReceiptFooter(s.branding.receiptFooter ?? '');
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: settingsApi.update,
    onSuccess: (res) => {
      setMessage(res.message);
      setErrorMsg(null);
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'settings'] });
    },
    onError: (err) => setErrorMsg((err as ApiError).message || 'Failed to save settings.'),
  });

  const handleSave = () => {
    setMessage(null);
    setErrorMsg(null);
    const parsedDueDay = Number(dueDay);
    if (Number.isNaN(parsedDueDay) || parsedDueDay < 1 || parsedDueDay > 28) {
      setErrorMsg('Default due day must be between 1 and 28.');
      return;
    }
    saveMutation.mutate({
      profile: { name: name.trim(), city: city.trim(), contactNumber: contactNumber.trim() },
      feeSettings: {
        defaultCurrency: 'PKR',
        defaultDueDay: parsedDueDay,
        lateFeeEnabled: false,
        lateFeeAmount: 0,
        partialPaymentAllowed: true,
      },
      regionalSettings: { language, timezone: 'Asia/Karachi', dateFormat: 'DD/MM/YYYY' },
      branding: {
        primaryColor: colors.primary,
        secondaryColor: colors.secondary,
        receiptFooter: receiptFooter.trim(),
      },
    });
  };

  return (
    <ScreenContainer padded={false} scrollable>
      <CustomHeader title="Madrasa Settings" subtitle="Profile, Fees & Regional" showBack onBackPress={() => router.back()} />
      {isLoading ? (
        <LoadingIndicator message="Loading settings..." />
      ) : (
        <View style={styles.content}>
          {errorMsg ? <ErrorMessage message={errorMsg} /> : null}
          {message ? <Text style={styles.success}>{message}</Text> : null}

          <Text style={styles.section}>Madrasa Profile</Text>
          <CustomInput label="Madrasa Name" value={name} onChangeText={setName} />
          <CustomInput label="City" value={city} onChangeText={setCity} />
          <CustomInput label="Contact Number" value={contactNumber} onChangeText={setContactNumber} keyboardType="phone-pad" />

          <Text style={styles.section}>Fee Defaults (PKR)</Text>
          <CustomInput
            label="Default Monthly Due Day (1–28)"
            value={dueDay}
            onChangeText={setDueDay}
            keyboardType="numeric"
          />
          <CustomInput label="Receipt Footer Message" value={receiptFooter} onChangeText={setReceiptFooter} />

          <Text style={styles.section}>Language (Asia/Karachi)</Text>
          <View style={styles.chipRow}>
            {(['en', 'ur'] as const).map((lang) => (
              <TouchableOpacity
                key={lang}
                onPress={() => setLanguage(lang)}
                style={[styles.chip, language === lang && styles.chipActive]}
              >
                <Text style={[styles.chipText, language === lang && styles.chipTextActive]}>
                  {lang === 'en' ? 'English' : 'اردو (Urdu)'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <CustomButton title="Save Settings" loading={saveMutation.isPending} onPress={handleSave} />
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.xs, paddingBottom: spacing['3xl'] },
  section: { ...typography.h3, color: colors.primaryDark, marginTop: spacing.md, marginBottom: spacing.xs },
  success: { ...typography.bodySmall, color: colors.success, fontWeight: '600', marginBottom: spacing.xs },
  chipRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.bodySmall, color: colors.textSecondary, fontWeight: '600' },
  chipTextActive: { color: colors.textInverse },
});
