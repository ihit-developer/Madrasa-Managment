import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type AcademicProgram = 'hifz' | 'nazra' | 'qaida' | 'other';
export type StudentStatus = 'active' | 'inactive' | 'suspended' | 'pending';

export interface IGuardianDetails {
  name: string;
  relationship: string;
  phone: string;
  alternatePhone?: string;
  address?: string;
}

export interface IStudent extends Document {
  _id: Types.ObjectId;
  userId?: Types.ObjectId;
  madrasaId?: Types.ObjectId;
  admissionNumber: string;
  fullName: string;
  fatherName: string;
  dateOfBirth?: Date;
  gender: 'male' | 'female';
  photo?: string;
  phone?: string;
  address?: string;
  guardianDetails: IGuardianDetails;
  admissionDate: Date;
  classSection?: string;
  academicProgram: AcademicProgram;
  previousInstitution?: string;
  status: StudentStatus;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const studentSchema = new Schema<IStudent>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      sparse: true,
      unique: true,
    },
    madrasaId: {
      type: Schema.Types.ObjectId,
      ref: 'Madrasa',
      index: true,
    },
    admissionNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      unique: true,
      index: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
      index: true,
    },
    fatherName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    dateOfBirth: {
      type: Date,
    },
    gender: {
      type: String,
      enum: ['male', 'female'],
      required: true,
    },
    photo: {
      type: String,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    guardianDetails: {
      name: { type: String, required: true, trim: true },
      relationship: { type: String, required: true, trim: true, default: 'Father' },
      phone: { type: String, required: true, trim: true },
      alternatePhone: { type: String, trim: true },
      address: { type: String, trim: true },
    },
    admissionDate: {
      type: Date,
      default: Date.now,
    },
    classSection: {
      type: String,
      trim: true,
      maxlength: 80,
    },
    academicProgram: {
      type: String,
      enum: ['hifz', 'nazra', 'qaida', 'other'],
      required: true,
      default: 'qaida',
      index: true,
    },
    previousInstitution: {
      type: String,
      trim: true,
      maxlength: 150,
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'suspended', 'pending'],
      default: 'active',
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  },
);

studentSchema.index({ madrasaId: 1, status: 1, academicProgram: 1 });

export const Student: Model<IStudent> = mongoose.model<IStudent>('Student', studentSchema);
