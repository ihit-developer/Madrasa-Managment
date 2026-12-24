import { api } from '@/services/api';
import { FeeInvoiceRecord } from '@/services/feeApi';

export interface FeeReminderRecord {
  _id: string;
  studentName: string;
  invoiceNumber: string;
  billingPeriod: string;
  reminderType: string;
  balanceSnapshot: number;
  channel: string;
  status: string;
  createdAt: string;
}

export interface FeeReminderDashboard {
  channels: { inApp: boolean; push: boolean; sms: boolean; whatsapp: boolean };
  counts: { overdueCount: number; upcomingCount: number; remindersSent: number };
  unpaidInvoices: FeeInvoiceRecord[];
  recentReminders: FeeReminderRecord[];
}

export const feeReminderApi = {
  getDashboard: () =>
    api.get<{ success: boolean; data: FeeReminderDashboard }>('/teacher/fee-reminders/dashboard'),
  send: (invoiceId: string) =>
    api.post<{ success: boolean; message: string }>('/teacher/fee-reminders/send', { invoiceId }),
};
