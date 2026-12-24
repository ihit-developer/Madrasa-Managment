import { api } from '@/services/api';
import { AuthUser } from '@/types/auth';

export interface StudentOverview {
  profile: AuthUser;
  totalAttendance: number;
  attendancePercentage: number;
  currentMonthFee: number;
  outstandingBalance: number;
  academicProgress: number;
  unreadNotifications: number;
  moduleAvailability: {
    profile: boolean;
    fees: boolean;
    attendance: boolean;
    academic: boolean;
    timetable: boolean;
    announcements: boolean;
    notifications: boolean;
  };
}

export interface StudentTeacherInfo {
  id: string;
  name: string;
  status: string;
}

export interface StudentAnnouncement {
  _id: string;
  title: string;
  description: string;
  priority: 'normal' | 'important' | 'urgent';
  publishedAt?: string;
  createdAt: string;
  createdByName: string;
}

export interface StudentInvoice {
  _id: string;
  invoiceNumber: string;
  billingPeriod: string;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  dueDate: string;
  status: string;
}

export interface StudentPayment {
  _id: string;
  invoiceNumber: string;
  receiptNumber: string;
  amount: number;
  paymentMethod: string;
  paymentDate: string;
  status: string;
  remarks?: string;
}

export interface StudentAttendanceRecord {
  _id: string;
  attendanceDate: string;
  status: 'present' | 'absent' | 'late' | 'leave';
  remarks?: string;
}

export interface StudentAcademicLesson {
  _id: string;
  lessonDate: string;
  academicProgram: string;
  surahOrBook?: string;
  lessonDetail?: string;
  completedTarget?: string;
  completionStatus: string;
  assessment?: string;
  remarks?: string;
}

export interface StudentTimetable {
  _id: string;
  title: string;
  className?: string;
  entries: Array<{
    dayOfWeek: string;
    startTime: string;
    endTime: string;
    subject: string;
    teacherName: string;
    room?: string;
    entryType: string;
  }>;
}

export interface StudentNotification {
  _id: string;
  type: string;
  title: string;
  message: string;
  priority: string;
  isRead?: boolean;
  readAt?: string;
  createdAt: string;
}

export const studentApi = {
  getOverview: () =>
    api.get<{ success: boolean; data: StudentOverview }>('/student/dashboard/overview'),
  getProfile: () =>
    api.get<{ success: boolean; data: { profile: AuthUser; notice: string } }>('/student/profile'),
  getTeacher: () =>
    api.get<{ success: boolean; data: { teacher: StudentTeacherInfo | null } }>('/student/teacher'),
  getAnnouncements: () =>
    api.get<{ success: boolean; data: { available: boolean; announcements: StudentAnnouncement[] } }>(
      '/student/announcements',
    ),
  getFees: () =>
    api.get<{ success: boolean; data: { available: boolean; currentMonthFee: number; totalInvoiced: number; totalPaid: number; outstandingBalance: number; invoices: StudentInvoice[] } }>('/student/fees'),
  getPayments: () =>
    api.get<{ success: boolean; data: { available: boolean; totalPaid: number; payments: StudentPayment[] } }>('/student/payments'),
  getAttendance: () =>
    api.get<{ success: boolean; data: { available: boolean; workingDays: number; present: number; absent: number; late: number; leave: number; percentage: number; records: StudentAttendanceRecord[] } }>('/student/attendance'),
  getAcademicProgress: () =>
    api.get<{ success: boolean; data: { available: boolean; category: string; progressPercentage: number; lessonCount: number; history: StudentAcademicLesson[] } }>('/student/academic-progress'),
  getTimetable: () =>
    api.get<{ success: boolean; data: { available: boolean; timetables: StudentTimetable[] } }>('/student/timetable'),
  getNotifications: () =>
    api.get<{ success: boolean; data: { available: boolean; unreadCount: number; notifications: StudentNotification[] } }>('/student/notifications'),
  markNotificationRead: (id: string) =>
    api.patch<{ success: boolean }>(`/student/notifications/${id}/read`),
  markAllNotificationsRead: () =>
    api.patch<{ success: boolean }>('/student/notifications/read-all'),
};
