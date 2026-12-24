import { api } from '@/services/api';

export type QuranProgram = 'hifz' | 'nazra' | 'qaida';
export type AssessmentLevel = 'excellent' | 'very_good' | 'good' | 'needs_improvement';

export interface AcademicLesson {
  _id: string;
  studentName: string;
  admissionNumber: string;
  academicProgram: QuranProgram;
  lessonDate: string;
  surahOrBook?: string;
  paraNumber?: number;
  lessonDetail?: string;
  revisionDetail?: string;
  completionStatus: 'completed' | 'partial' | 'pending';
  mistakesCount: number;
  assessment?: AssessmentLevel;
  remarks?: string;
}

export const academicApi = {
  list: (program?: string) =>
    api.get<{ success: boolean; data: { lessons: AcademicLesson[] } }>(
      `/teacher/academic-progress${program && program !== 'all' ? `?program=${program}` : ''}`,
    ),
  create: (payload: {
    studentId: string;
    academicProgram: QuranProgram;
    surahOrBook?: string;
    paraNumber?: number;
    lessonDetail?: string;
    revisionDetail?: string;
    mistakesCount?: number;
    assessment?: AssessmentLevel;
    remarks?: string;
  }) =>
    api.post<{ success: boolean; message: string; data: { lesson: AcademicLesson } }>(
      '/teacher/academic-progress',
      payload,
    ),
};
