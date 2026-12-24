import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type DayOfWeek =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface ITimetableEntry {
  _id?: Types.ObjectId;
  dayOfWeek: DayOfWeek;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  subject: string;
  teacherId: Types.ObjectId;
  teacherName: string;
  room?: string;
  entryType: 'class' | 'break' | 'prayer' | 'revision';
}

export interface ITimetable extends Document {
  _id: Types.ObjectId;
  madrasaId?: Types.ObjectId;
  title: string;
  classId?: Types.ObjectId;
  className?: string;
  academicYear: string;
  status: 'draft' | 'published' | 'archived';
  entries: ITimetableEntry[];
  createdBy: Types.ObjectId;
  publishedBy?: Types.ObjectId;
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const timetableEntrySchema = new Schema<ITimetableEntry>(
  {
    dayOfWeek: {
      type: String,
      enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
      required: true,
    },
    startTime: { type: String, required: true, trim: true },
    endTime: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true, maxlength: 100 },
    teacherId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    teacherName: { type: String, required: true, trim: true },
    room: { type: String, trim: true, maxlength: 60 },
    entryType: { type: String, enum: ['class', 'break', 'prayer', 'revision'], default: 'class' },
  },
  { _id: true },
);

const timetableSchema = new Schema<ITimetable>(
  {
    madrasaId: { type: Schema.Types.ObjectId, ref: 'Madrasa', index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    classId: { type: Schema.Types.ObjectId, ref: 'Class', index: true },
    className: { type: String, trim: true },
    academicYear: { type: String, default: () => String(new Date().getFullYear()) },
    status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft', index: true },
    entries: [timetableEntrySchema],
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    publishedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    publishedAt: { type: Date },
  },
  { timestamps: true },
);

export const Timetable: Model<ITimetable> = mongoose.model<ITimetable>('Timetable', timetableSchema);
