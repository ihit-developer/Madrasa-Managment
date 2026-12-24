import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export interface INotification extends Document {
  _id: Types.ObjectId;
  madrasaId?: Types.ObjectId;
  recipientUserId: Types.ObjectId;
  type: 'announcement' | 'fee' | 'attendance' | 'academic' | 'timetable' | 'system';
  title: string;
  message: string;
  priority: 'normal' | 'important' | 'urgent';
  relatedEntityId?: string;
  readAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    madrasaId: { type: Schema.Types.ObjectId, ref: 'Madrasa', index: true },
    recipientUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: ['announcement', 'fee', 'attendance', 'academic', 'timetable', 'system'],
      default: 'announcement',
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    priority: { type: String, enum: ['normal', 'important', 'urgent'], default: 'normal' },
    relatedEntityId: { type: String },
    readAt: { type: Date, default: undefined },
  },
  { timestamps: true },
);

notificationSchema.index({ recipientUserId: 1, readAt: 1, createdAt: -1 });

export const Notification: Model<INotification> = mongoose.model<INotification>(
  'Notification',
  notificationSchema,
);
