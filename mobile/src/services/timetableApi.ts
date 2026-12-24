import { api } from '@/services/api';

export interface TimetableEntry {
  _id: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  subject: string;
  teacherName: string;
  room?: string;
  entryType: 'class' | 'break' | 'prayer' | 'revision';
}

export interface TimetableRecord {
  _id: string;
  title: string;
  className?: string;
  academicYear: string;
  status: 'draft' | 'published' | 'archived';
  entries: TimetableEntry[];
}

export const timetableApi = {
  list: () => api.get<{ success: boolean; data: { timetables: TimetableRecord[] } }>('/teacher/timetable'),
  create: (payload: { title: string; className?: string }) =>
    api.post<{ success: boolean; message: string; data: { timetable: TimetableRecord } }>(
      '/teacher/timetable',
      payload,
    ),
  publish: (id: string) =>
    api.post<{ success: boolean; message: string }>(`/teacher/timetable/${id}/publish`),
};
