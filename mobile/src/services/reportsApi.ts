import { api } from '@/services/api';

export interface TeacherReportsOverview {
  currency: string;
  students: { total: number; active: number };
  fees: { totalInvoiced: number; totalCollected: number; totalPending: number };
  attendance: { totalRecords: number };
  academic: { totalLessons: number };
  finance: {
    totalDonations: number;
    restrictedDonations: number;
    totalExpenses: number;
    netCashMovement: number;
  };
  announcements: { total: number };
}

export const reportsApi = {
  getOverview: (params?: { year?: number; month?: number }) => {
    const query = new URLSearchParams();
    if (params?.year) query.set('year', String(params.year));
    if (params?.month) query.set('month', String(params.month));
    const qs = query.toString();
    return api.get<{ success: boolean; data: TeacherReportsOverview }>(
      `/teacher/reports/overview${qs ? `?${qs}` : ''}`,
    );
  },
};
