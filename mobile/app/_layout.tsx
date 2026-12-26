import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { asyncStoragePersister, queryClient } from '@/services/queryClient';
import { useAuthStore } from '@/store/authStore';
import { SplashIntro } from '@/components/common/SplashIntro';
import { registerForPushNotificationsAsync } from '@/utils/pushNotifications';
import { colors } from '@/constants/colors';

export default function RootLayout() {
  const restoreSession = useAuthStore((s) => s.restoreSession);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.body.style.backgroundColor = colors.primaryDark;
    }
    void restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    if (isAuthenticated) {
      void registerForPushNotificationsAsync();
    }
  }, [isAuthenticated]);

  return (
    <SafeAreaProvider style={{ flex: 1, backgroundColor: colors.primaryDark }}>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={{ persister: asyncStoragePersister }}
      >
        <StatusBar style="light" />
        <View style={{ flex: 1, backgroundColor: colors.primaryDark }}>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.primaryDark },
            }}
          >
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(super-admin)" />
          <Stack.Screen name="(teacher)" />
          <Stack.Screen name="(student)" />
          <Stack.Screen name="profile" />
          <Stack.Screen name="change-password" />
          <Stack.Screen name="session-expired" />
            <Stack.Screen name="unauthorized" />
          </Stack>
          <SplashIntro />
        </View>
      </PersistQueryClientProvider>
    </SafeAreaProvider>
  );
}
