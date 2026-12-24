import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type QuranProgram = 'hifz' | 'nazra' | 'qaida';
export type LessonCompletionStatus = 'completed' | 'partial' | 'pending';
export type AssessmentLevel = 'excellent' | 'very_good' | 'good' | 'needs_improvement';

export interface IAcademicProgress extends Document {
  _id: Types.ObjectId;
  madrasaId?: Types.ObjectId;
  studentId: Types.ObjectId;
  studentName: string;
  admissionNumber: string;
  teacherId: Types.ObjectId;
  academicProgram: QuranProgram;
  lessonDate: string; // YYYY-MM-DD
  surahOrBook?: string;
  paraNumber?: number;
  lessonDetail?: string;
  revisionDetail?: string;
  target?: string;
  completedTarget?: string;
  completionStatus: LessonCompletionStatus;
  mistakesCount: number;
  assessment?: AssessmentLevel;
  remarks?: string;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const academicProgressSchema = new Schema<IAcademicProgress>(
  {
    madrasaId: { type: Schema.Types.ObjectId, ref: 'Madrasa', index: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    studentName: { type: String, required: true, trim: true },
    admissionNumber: { type: String, required: true, trim: true },
    teacherId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    academicProgram: { type: String, enum: ['hifz', 'nazra', 'qaida'], required: true, index: true },
    lessonDate: { type: String, required: true, trim: true, index: true },
    surahOrBook: { type: String, trim: true, maxlength: 120 },
    paraNumber: { type: Number, min: 1, max: 30 },
    lessonDetail: { type: String, trim: true, maxlength: 250 },
    revisionDetail: { type: String, trim: true, maxlength: 250 },
    target: { type: String, trim: true, maxlength: 200 },
    completedTarget: { type: String, trim: true, maxlength: 200 },
    completionStatus: {
      type: String,
      enum: ['completed', 'partial', 'pending'],
      default: 'completed',
    },
    mistakesCount: { type: Number, default: 0, min: 0 },
    assessment: {
      type: String,
      enum: ['excellent', 'very_good', 'good', 'needs_improvement'],
    },
    remarks: { type: String, trim: true, maxlength: 400 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

academicProgressSchema.index({ studentId: 1, academicProgram: 1, lessonDate: -1 });

export const AcademicProgress: Model<IAcademicProgress> = mongoose.model<IAcademicProgress>(
  'AcademicProgress',
  academicProgressSchema,
);
