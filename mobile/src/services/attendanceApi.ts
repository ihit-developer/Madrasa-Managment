import { api } from '@/services/api';

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave';

export interface AttendanceRecord {
  _id: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  attendanceDate: string;
  status: AttendanceStatus;
  remarks?: string;
}

export interface AttendanceSummary {
  date: string;
  total: number;
  present: number;
  absent: number;
  late: number;
  leave: number;
}

export const attendanceApi = {
  getDaily: (date: string) =>
    api.get<{ success: boolean; data: { records: AttendanceRecord[]; summary: AttendanceSummary } }>(
      `/teacher/attendance/daily?date=${date}`,
    ),
  submitBulk: (payload: {
    attendanceDate: string;
    entries: Array<{ studentId: string; status: AttendanceStatus; remarks?: string }>;
  }) =>
    api.post<{ success: boolean; message: string }>('/teacher/attendance/bulk', payload),
};
