import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type AnnouncementPriority = 'normal' | 'important' | 'urgent';
export type AnnouncementStatus = 'draft' | 'published' | 'archived';

export interface IAnnouncement extends Document {
  _id: Types.ObjectId;
  madrasaId?: Types.ObjectId;
  title: string;
  description: string;
  priority: AnnouncementPriority;
  targetType: 'all_students' | 'class' | 'selected';
  status: AnnouncementStatus;
  publishedAt?: Date;
  createdBy: Types.ObjectId;
  createdByName: string;
  createdAt: Date;
  updatedAt: Date;
}

const announcementSchema = new Schema<IAnnouncement>(
  {
    madrasaId: { type: Schema.Types.ObjectId, ref: 'Madrasa', index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    priority: { type: String, enum: ['normal', 'important', 'urgent'], default: 'normal' },
    targetType: { type: String, enum: ['all_students', 'class', 'selected'], default: 'all_students' },
    status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft', index: true },
    publishedAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    createdByName: { type: String, required: true, trim: true },
  },
  { timestamps: true },
);

export const Announcement: Model<IAnnouncement> = mongoose.model<IAnnouncement>(
  'Announcement',
  announcementSchema,
);
