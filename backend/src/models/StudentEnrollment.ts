import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export interface IStudentEnrollment extends Document {
  _id: Types.ObjectId;
  madrasaId?: Types.ObjectId;
  studentId: Types.ObjectId;
  classId: Types.ObjectId;
  sectionId?: Types.ObjectId;
  academicProgramId?: Types.ObjectId;
  effectiveDate: Date;
  endDate?: Date;
  assignedBy: Types.ObjectId;
  remarks?: string;
  status: 'active' | 'completed' | 'transferred';
  createdAt: Date;
  updatedAt: Date;
}

const studentEnrollmentSchema = new Schema<IStudentEnrollment>(
  {
    madrasaId: { type: Schema.Types.ObjectId, ref: 'Madrasa', index: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    classId: { type: Schema.Types.ObjectId, ref: 'Class', required: true, index: true },
    sectionId: { type: Schema.Types.ObjectId, ref: 'Section' },
    academicProgramId: { type: Schema.Types.ObjectId, ref: 'AcademicProgram' },
    effectiveDate: { type: Date, default: Date.now },
    endDate: { type: Date },
    assignedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    remarks: { type: String, trim: true, maxlength: 300 },
    status: { type: String, enum: ['active', 'completed', 'transferred'], default: 'active', index: true },
  },
  { timestamps: true },
);

studentEnrollmentSchema.index({ studentId: 1, status: 1 });

export const StudentEnrollment: Model<IStudentEnrollment> = mongoose.model<IStudentEnrollment>(
  'StudentEnrollment',
  studentEnrollmentSchema,
);
