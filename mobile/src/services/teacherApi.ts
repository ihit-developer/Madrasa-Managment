import { api } from '@/services/api';
import { AuthUser } from '@/types/auth';

export interface TeacherOverview {
  totalStudents: number;
  activeStudents: number;
  todayPresent: number;
  todayAbsent: number;
  monthlyFeeCollection: number;
  pendingFees: number;
  hifzStudents: number;
  nazraStudents: number;
  qaidaStudents: number;
  recentActivitiesCount: number;
  moduleAvailability: {
    students: boolean;
    fees: boolean;
    attendance: boolean;
    academic: boolean;
  };
}

export interface TeacherActivity {
  _id: string;
  action: string;
  description: string;
  createdAt: string;
}

export const teacherApi = {
  getOverview: () =>
    api.get<{ success: boolean; data: TeacherOverview }>('/teacher/dashboard/overview'),
  getRecentActivities: () =>
    api.get<{ success: boolean; data: { activities: TeacherActivity[] } }>(
      '/teacher/dashboard/recent-activities',
    ),
  getProfile: () =>
    api.get<{ success: boolean; data: { profile: AuthUser } }>('/teacher/profile'),
  updateProfile: (payload: { name?: string; email?: string; phone?: string }) =>
    api.patch<{ success: boolean; message: string; data: { profile: AuthUser } }>(
      '/teacher/profile',
      payload,
    ),
};
