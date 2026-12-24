import { api } from '@/services/api';

export type PaymentMethod = 'cash' | 'bank_transfer' | 'jazzcash' | 'easypaisa' | 'other';

export interface PaymentRecord {
  _id: string;
  invoiceId: string;
  studentName: string;
  admissionNumber: string;
  invoiceNumber: string;
  receiptNumber: string;
  amount: number;
  currency: string;
  paymentMethod: PaymentMethod;
  transactionReference?: string;
  paymentDate: string;
  receivedByName: string;
  status: 'completed' | 'reversed';
}

export const paymentApi = {
  list: () =>
    api.get<{
      success: boolean;
      data: { payments: PaymentRecord[]; summary: { totalCollected: number; count: number } };
    }>('/teacher/payments'),
  record: (payload: {
    invoiceId: string;
    amount: number;
    paymentMethod: PaymentMethod;
    paymentDate?: string;
    transactionReference?: string;
    remarks?: string;
  }) =>
    api.post<{ success: boolean; message: string; data: { payment: PaymentRecord } }>(
      '/teacher/payments',
      payload,
    ),
  reverse: (id: string, reason?: string) =>
    api.post<{ success: boolean; message: string }>(`/teacher/payments/${id}/reverse`, {
      reason,
    }),
};
