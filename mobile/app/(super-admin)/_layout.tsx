import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { useAuthStore } from '@/store/authStore';
import { colors } from '@/constants/colors';

export default function SuperAdminLayout() {
  const { user, isAuthenticated, isInitializing } = useAuthStore();

  if (isInitializing) return null;
  if (!isAuthenticated || !user) return <Redirect href="/(auth)/login" />;
  if (user.role !== 'super_admin') return <Redirect href="/unauthorized" />;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}
