import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'madrasa_access_token';
const REFRESH_TOKEN_KEY = 'madrasa_refresh_token';
const SAVED_LOGIN_KEY = 'madrasa_saved_login';

const isWeb = Platform.OS === 'web';

const getItem = async (key: string): Promise<string | null> => {
  if (isWeb) {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  }
  return SecureStore.getItemAsync(key);
};

const setItem = async (key: string, value: string): Promise<void> => {
  if (isWeb) {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
};

const deleteItem = async (key: string): Promise<void> => {
  if (isWeb) {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
};

export const tokenStorage = {
  getAccessToken: () => getItem(ACCESS_TOKEN_KEY),
  getRefreshToken: () => getItem(REFRESH_TOKEN_KEY),
  setTokens: async (accessToken: string, refreshToken: string) => {
    await Promise.all([setItem(ACCESS_TOKEN_KEY, accessToken), setItem(REFRESH_TOKEN_KEY, refreshToken)]);
  },
  clearTokens: async () => {
    await Promise.all([deleteItem(ACCESS_TOKEN_KEY), deleteItem(REFRESH_TOKEN_KEY)]);
  },
  saveLastLogin: async (data: { identifier: string; password: string; role: string; name: string }) => {
    await setItem(SAVED_LOGIN_KEY, JSON.stringify(data));
  },
  getLastLogin: async (): Promise<{ identifier: string; password: string; role: string; name: string } | null> => {
    const raw = await getItem(SAVED_LOGIN_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as { identifier: string; password: string; role: string; name: string };
    } catch {
      return null;
    }
  },
  clearLastLogin: async () => {
    await deleteItem(SAVED_LOGIN_KEY);
  },
};
