import { api } from '@/services/api';

export interface FeeInvoiceRecord {
  _id: string;
  invoiceNumber: string;
  studentName: string;
  admissionNumber: string;
  billingPeriod: string;
  itemsSnapshot?: Array<{ categoryName: string; amount: number }>;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  currency: string;
  dueDate: string;
  status: 'draft' | 'unpaid' | 'partial' | 'paid' | 'overdue' | 'cancelled';
}

export interface FeeInvoicesResponse {
  success: boolean;
  data: {
    invoices: FeeInvoiceRecord[];
    summary: { totalInvoiced: number; totalPending: number; count: number };
  };
}

export interface CategoryTuitionRates {
  hifz: number;
  nazra: number;
  qaida: number;
  other: number;
}

export const feeApi = {
  getCategoryRates: () =>
    api.get<{ success: boolean; data: { rates: CategoryTuitionRates; defaultDueDay: number } }>(
      '/teacher/fees/category-rates',
    ),
  updateCategoryRates: (payload: Partial<CategoryTuitionRates> & { defaultDueDay?: number }) =>
    api.put<{
      success: boolean;
      message: string;
      data: { rates: CategoryTuitionRates; defaultDueDay: number };
    }>('/teacher/fees/category-rates', payload),
  listInvoices: () => api.get<FeeInvoicesResponse>('/teacher/fees/invoices'),
  generateMonthly: (payload: { billingPeriod: string; feeAmount?: number; categoryName?: string }) =>
    api.post<{ success: boolean; message: string; data: { createdCount: number; skippedCount: number } }>(
      '/teacher/fees/generate-monthly',
      payload,
    ),
  updateInvoice: (id: string, payload: { totalAmount?: number; dueDate?: string }) =>
    api.patch<{ success: boolean; message: string; data: { invoice: FeeInvoiceRecord } }>(
      `/teacher/fees/invoices/${id}`,
      payload,
    ),
  deleteInvoice: (id: string) =>
    api.delete<{ success: boolean; message: string }>(`/teacher/fees/invoices/${id}`),
  cancelInvoice: (id: string) =>
    api.post<{ success: boolean; message: string }>(`/teacher/fees/invoices/${id}/cancel`),
};
