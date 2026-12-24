import { api } from '@/services/api';
import { AuthUser, AccountStatus } from '@/types/auth';

export interface DashboardOverview {
  totalMadrasas: number;
  totalTeachers: number;
  activeTeachers: number;
  inactiveTeachers: number;
  totalStudents: number;
  activeStudents: number;
  totalInvoiced?: number;
  monthlyFeeCollection: number;
  pendingFeeAmount: number;
  todayAttendancePercent: number;
  totalExpenses: number;
  totalAuditLogs: number;
  moduleAvailability: {
    teachers: boolean;
    students: boolean;
    fees: boolean;
    attendance: boolean;
    academic: boolean;
    finance: boolean;
  };
}

export interface AuditActivity {
  _id: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  description: string;
  entityType: string;
  entityId?: string;
  createdAt: string;
}

export interface ReportCatalogItem {
  id: string;
  title: string;
  available: boolean;
}

export const superAdminApi = {
  getOverview: () =>
    api.get<{ success: boolean; data: DashboardOverview }>('/super-admin/dashboard/overview'),
  getTeachers: () =>
    api.get<{ success: boolean; data: { teachers: AuthUser[] } }>('/super-admin/teachers'),
  getTeacherById: (id: string) =>
    api.get<{ success: boolean; data: { teacher: AuthUser } }>(`/super-admin/teachers/${id}`),
  createTeacher: (payload: {
    name: string;
    username: string;
    email?: string;
    phone?: string;
    password: string;
  }) =>
    api.post<{ success: boolean; message: string; data: { teacher: AuthUser } }>(
      '/super-admin/teachers',
      payload,
    ),
  updateTeacher: (id: string, payload: {
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    qualification?: string;
    specialization?: string;
    joiningDate?: string;
  }) =>
    api.patch<{ success: boolean; message: string; data: { teacher: AuthUser } }>(
      `/super-admin/teachers/${id}`,
      payload,
    ),
  deleteTeacher: (id: string) =>
    api.delete<{ success: boolean; message: string }>(`/super-admin/teachers/${id}`),
  updateTeacherStatus: (id: string, status: AccountStatus) =>
    api.patch<{ success: boolean; message: string; data: { teacher: AuthUser } }>(
      `/super-admin/teachers/${id}/status`,
      { status },
    ),
  revokeTeacherSessions: (id: string) =>
    api.post<{ success: boolean; message: string; data: { revokedCount: number } }>(
      `/super-admin/teachers/${id}/revoke-sessions`,
    ),
  inviteTeacher: (id: string) =>
    api.post<{ success: boolean; message: string; data: { expiresAt: string } }>(
      `/super-admin/teachers/${id}/invite`,
    ),
  getTeacherActivities: (id: string) =>
    api.get<{ success: boolean; data: { activities: AuditActivity[] } }>(
      `/super-admin/teachers/${id}/activities`,
    ),
  getActivities: () =>
    api.get<{ success: boolean; data: { activities: AuditActivity[] } }>('/super-admin/activities'),
  getStudents: () =>
    api.get<{ success: boolean; data: { students: AuthUser[] } }>('/super-admin/students'),
  getReports: () =>
    api.get<{ success: boolean; data: { reports: ReportCatalogItem[] } }>('/super-admin/reports'),
};
