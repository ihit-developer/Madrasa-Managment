import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave';

export interface IAttendanceCorrection {
  previousStatus: AttendanceStatus;
  newStatus: AttendanceStatus;
  reason: string;
  correctedBy: Types.ObjectId;
  correctedAt: Date;
}

export interface IAttendance extends Document {
  _id: Types.ObjectId;
  madrasaId?: Types.ObjectId;
  studentId: Types.ObjectId;
  studentName: string;
  admissionNumber: string;
  classId?: Types.ObjectId;
  attendanceDate: string; // YYYY-MM-DD (local date)
  status: AttendanceStatus;
  remarks?: string;
  markedBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  correctionHistory: IAttendanceCorrection[];
  createdAt: Date;
  updatedAt: Date;
}

const attendanceSchema = new Schema<IAttendance>(
  {
    madrasaId: { type: Schema.Types.ObjectId, ref: 'Madrasa', index: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    studentName: { type: String, required: true, trim: true },
    admissionNumber: { type: String, required: true, trim: true },
    classId: { type: Schema.Types.ObjectId, ref: 'Class', index: true },
    attendanceDate: { type: String, required: true, trim: true, index: true },
    status: {
      type: String,
      enum: ['present', 'absent', 'late', 'leave'],
      required: true,
      index: true,
    },
    remarks: { type: String, trim: true, maxlength: 250 },
    markedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    correctionHistory: [
      {
        previousStatus: { type: String, enum: ['present', 'absent', 'late', 'leave'], required: true },
        newStatus: { type: String, enum: ['present', 'absent', 'late', 'leave'], required: true },
        reason: { type: String, required: true, trim: true },
        correctedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        correctedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

attendanceSchema.index({ studentId: 1, attendanceDate: 1 }, { unique: true });

export const Attendance: Model<IAttendance> = mongoose.model<IAttendance>('Attendance', attendanceSchema);
