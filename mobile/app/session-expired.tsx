import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Clock } from 'lucide-react-native';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { EmptyState } from '@/components/common/EmptyState';
import { CustomButton } from '@/components/forms/CustomButton';
import { useAuthStore } from '@/store/authStore';
import { colors } from '@/constants/colors';
import { spacing } from '@/constants/spacing';

export default function SessionExpiredScreen() {
  const clearSessionExpired = useAuthStore((s) => s.clearSessionExpired);

  const handleReturn = () => {
    clearSessionExpired();
    router.replace('/(auth)/login');
  };

  return (
    <ScreenContainer contentContainerStyle={styles.container}>
      <EmptyState
        icon={<Clock size={30} color={colors.warning} />}
        title="Session Expired"
        description="Your session has expired or was revoked. Please sign in again to continue."
      />
      <View style={styles.btnWrap}>
        <CustomButton title="Sign In Again" onPress={handleReturn} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { justifyContent: 'center' },
  btnWrap: { marginTop: spacing.lg },
});
