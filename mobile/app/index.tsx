import React from 'react';
import { Redirect } from 'expo-router';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { useAuthStore } from '@/store/authStore';

export default function IndexGate() {
  const { user, isAuthenticated, isInitializing, sessionExpired } = useAuthStore();

  if (isInitializing) {
    return (
      <ScreenContainer contentContainerStyle={{ justifyContent: 'center' }}>
        <LoadingIndicator message="Restoring your session..." />
      </ScreenContainer>
    );
  }

  if (sessionExpired) {
    return <Redirect href="/session-expired" />;
  }

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  if (user.role === 'super_admin') {
    return <Redirect href="/(super-admin)" />;
  }
  if (user.role === 'teacher') {
    return <Redirect href="/(teacher)" />;
  }
  return <Redirect href="/(student)" />;
}
