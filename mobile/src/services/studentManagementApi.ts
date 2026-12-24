import { api } from '@/services/api';

export type AcademicProgram = 'hifz' | 'nazra' | 'qaida' | 'other';
export type StudentStatus = 'active' | 'inactive' | 'suspended' | 'pending';

export interface StudentRecord {
  _id: string;
  userId?: string;
  admissionNumber: string;
  fullName: string;
  fatherName: string;
  gender: 'male' | 'female';
  phone?: string;
  address?: string;
  classSection?: string;
  academicProgram: AcademicProgram;
  status: StudentStatus;
  admissionDate: string;
  guardianDetails: {
    name: string;
    relationship: string;
    phone: string;
    alternatePhone?: string;
    address?: string;
  };
  createdAt: string;
}

export interface CreateStudentPayload {
  fullName: string;
  fatherName: string;
  gender: 'male' | 'female';
  phone?: string;
  address?: string;
  guardianName: string;
  guardianRelationship?: string;
  guardianPhone: string;
  classSection?: string;
  academicProgram: AcademicProgram;
  previousInstitution?: string;
  loginUsername?: string;
  loginEmail?: string;
  loginPassword?: string;
}

export const studentManagementApi = {
  list: (params?: { search?: string; program?: string; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.program && params.program !== 'all') query.set('program', params.program);
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    const qs = query.toString();
    return api.get<{ success: boolean; data: { students: StudentRecord[] } }>(
      `/teacher/students${qs ? `?${qs}` : ''}`,
    );
  },
  getById: (id: string) =>
    api.get<{ success: boolean; data: { student: StudentRecord; loginEmail?: string } }>(
      `/teacher/students/${id}`,
    ),
  grantLogin: (id: string, payload?: { loginEmail?: string; loginPassword?: string }) =>
    api.post<{
      success: boolean;
      message: string;
      data: { student: StudentRecord; login: { email?: string; username: string; password?: string } };
    }>(`/teacher/students/${id}/grant-login`, payload ?? {}),
  create: (payload: CreateStudentPayload) =>
    api.post<{ success: boolean; message: string; data: { student: StudentRecord } }>(
      '/teacher/students',
      payload,
    ),
  bulkCreate: (students: CreateStudentPayload[]) =>
    api.post<{
      success: boolean;
      message: string;
      data: { createdCount: number; skippedCount: number };
    }>('/teacher/students/bulk', { students }),
  update: (id: string, payload: Partial<CreateStudentPayload>) =>
    api.patch<{ success: boolean; message: string; data: { student: StudentRecord } }>(
      `/teacher/students/${id}`,
      payload,
    ),
  remove: (id: string) =>
    api.delete<{ success: boolean; message: string }>(`/teacher/students/${id}`),
  bulkRemove: (ids: string[]) =>
    api.post<{ success: boolean; message: string; data: { deletedCount: number } }>(
      '/teacher/students/bulk-delete',
      { ids },
    ),
  updateStatus: (id: string, status: StudentStatus) =>
    api.patch<{ success: boolean; message: string; data: { student: StudentRecord } }>(
      `/teacher/students/${id}/status`,
      { status },
    ),
};
