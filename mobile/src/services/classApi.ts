import { api } from '@/services/api';

export interface ClassRecord {
  _id: string;
  name: string;
  code: string;
  academicYear: string;
  capacity?: number;
  status: 'active' | 'inactive';
}

export const classApi = {
  listClasses: () =>
    api.get<{ success: boolean; data: { classes: ClassRecord[] } }>('/teacher/classes'),
  createClass: (payload: { name: string; code: string; academicYear?: string; capacity?: number }) =>
    api.post<{ success: boolean; message: string; data: { class: ClassRecord } }>(
      '/teacher/classes',
      payload,
    ),
  updateClassStatus: (id: string, status: 'active' | 'inactive') =>
    api.patch<{ success: boolean; message: string; data: { class: ClassRecord } }>(
      `/teacher/classes/${id}/status`,
      { status },
    ),
};
