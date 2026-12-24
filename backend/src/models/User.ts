import mongoose, { Document, Model, Schema, Types } from 'mongoose';
import { AccountStatus, SafeUser, UserRole } from '../types/auth.types';

export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  username: string;
  email?: string;
  phone?: string;
  password: string;
  role: UserRole;
  madrasaId?: Types.ObjectId;
  studentId?: Types.ObjectId;
  teacherId?: string;
  address?: string;
  qualification?: string;
  specialization?: string;
  joiningDate?: Date;
  status: AccountStatus;
  mustChangePassword: boolean;
  createdBy?: Types.ObjectId;
  lastLoginAt?: Date;
  passwordResetTokenHash?: string;
  passwordResetExpiresAt?: Date;
  invitationTokenHash?: string;
  invitationExpiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  toSafeObject(): SafeUser;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      minlength: 3,
      maxlength: 50,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      sparse: true,
      unique: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email address format'],
    },
    phone: {
      type: String,
      trim: true,
      match: [/^\+?[0-9\-\s]{7,20}$/, 'Invalid phone number format'],
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['super_admin', 'teacher', 'student'],
      required: true,
      index: true,
    },
    madrasaId: {
      type: Schema.Types.ObjectId,
      ref: 'Madrasa',
      index: true,
    },
    studentId: {
      type: Schema.Types.ObjectId,
      ref: 'Student',
      index: true,
    },
    teacherId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    address: {
      type: String,
      trim: true,
      maxlength: 250,
    },
    qualification: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    specialization: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    joiningDate: {
      type: Date,
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'suspended', 'pending'],
      default: 'active',
      index: true,
    },
    mustChangePassword: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    lastLoginAt: {
      type: Date,
    },
    passwordResetTokenHash: {
      type: String,
      select: false,
    },
    passwordResetExpiresAt: {
      type: Date,
      select: false,
    },
    invitationTokenHash: {
      type: String,
      select: false,
    },
    invitationExpiresAt: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: true,
  },
);

userSchema.index({ madrasaId: 1, role: 1, status: 1 });

userSchema.methods.toSafeObject = function (this: IUser): SafeUser {
  return {
    id: this._id.toString(),
    name: this.name,
    username: this.username,
    email: this.email,
    phone: this.phone,
    role: this.role,
    madrasaId: this.madrasaId?.toString(),
    studentId: this.studentId?.toString(),
    teacherId: this.teacherId,
    address: this.address,
    qualification: this.qualification,
    specialization: this.specialization,
    joiningDate: this.joiningDate,
    status: this.status,
    mustChangePassword: this.mustChangePassword,
    lastLoginAt: this.lastLoginAt,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const User: Model<IUser> = mongoose.model<IUser>('User', userSchema);
