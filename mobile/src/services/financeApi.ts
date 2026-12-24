import { api } from '@/services/api';

export interface FinancialOverview {
  currency: string;
  totalFeeCollections: number;
  totalDonations: number;
  restrictedDonations: number;
  totalExpenses: number;
  netCashMovement: number;
}

export interface ExpenseRecord {
  _id: string;
  referenceNumber: string;
  title: string;
  category: string;
  amount: number;
  expenseDate: string;
  paymentMethod: string;
  vendorName?: string;
}

export interface DonationRecord {
  _id: string;
  referenceNumber: string;
  category: string;
  donorName?: string;
  isAnonymous: boolean;
  restrictedPurpose: boolean;
  amount: number;
  donationDate: string;
  paymentMethod: string;
}

export const financeApi = {
  getOverview: () =>
    api.get<{ success: boolean; data: FinancialOverview }>('/teacher/financial-reports/overview'),
  listExpenses: () =>
    api.get<{ success: boolean; data: { expenses: ExpenseRecord[] } }>('/teacher/expenses'),
  createExpense: (payload: { title: string; category: string; amount: number; vendorName?: string }) =>
    api.post<{ success: boolean; message: string }>('/teacher/expenses', payload),
  listDonations: () =>
    api.get<{ success: boolean; data: { donations: DonationRecord[] } }>('/teacher/donations'),
  createDonation: (payload: {
    category: string;
    donorName?: string;
    isAnonymous?: boolean;
    restrictedPurpose?: boolean;
    amount: number;
  }) => api.post<{ success: boolean; message: string }>('/teacher/donations', payload),
};
