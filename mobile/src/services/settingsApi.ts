import { api } from '@/services/api';

export interface MadrasaSettingsData {
  profile: {
    name: string;
    city?: string;
    address?: string;
    contactNumber?: string;
    principalName?: string;
  };
  branding: {
    primaryColor: string;
    secondaryColor: string;
    receiptFooter?: string;
  };
  feeSettings: {
    defaultCurrency: string;
    defaultDueDay: number;
    lateFeeEnabled: boolean;
    lateFeeAmount: number;
    partialPaymentAllowed: boolean;
  };
  regionalSettings: {
    language: 'en' | 'ur';
    timezone: string;
    dateFormat: string;
  };
}

export const settingsApi = {
  get: () => api.get<{ success: boolean; data: { settings: MadrasaSettingsData } }>('/teacher/settings'),
  update: (payload: Partial<MadrasaSettingsData>) =>
    api.put<{ success: boolean; message: string; data: { settings: MadrasaSettingsData } }>(
      '/teacher/settings',
      payload,
    ),
};
