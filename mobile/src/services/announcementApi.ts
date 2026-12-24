import { api } from '@/services/api';

export type AnnouncementPriority = 'normal' | 'important' | 'urgent';

export interface AnnouncementRecord {
  _id: string;
  title: string;
  description: string;
  priority: AnnouncementPriority;
  status: 'draft' | 'published' | 'archived';
  publishedAt?: string;
  createdByName: string;
  createdAt: string;
}

export const announcementApi = {
  list: () =>
    api.get<{ success: boolean; data: { announcements: AnnouncementRecord[] } }>(
      '/teacher/announcements',
    ),
  create: (payload: {
    title: string;
    description: string;
    priority: AnnouncementPriority;
    publishNow?: boolean;
  }) =>
    api.post<{ success: boolean; message: string; data: { announcement: AnnouncementRecord } }>(
      '/teacher/announcements',
      payload,
    ),
};
