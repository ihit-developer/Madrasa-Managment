import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export interface IClass extends Document {
  _id: Types.ObjectId;
  madrasaId?: Types.ObjectId;
  name: string;
  code: string;
  description?: string;
  academicYear: string;
  capacity?: number;
  assignedTeacherIds: Types.ObjectId[];
  status: 'active' | 'inactive';
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const classSchema = new Schema<IClass>(
  {
    madrasaId: { type: Schema.Types.ObjectId, ref: 'Madrasa', index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    code: { type: String, required: true, trim: true, uppercase: true, maxlength: 30 },
    description: { type: String, trim: true, maxlength: 300 },
    academicYear: { type: String, required: true, trim: true, default: () => String(new Date().getFullYear()) },
    capacity: { type: Number, min: 1 },
    assignedTeacherIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

classSchema.index({ madrasaId: 1, code: 1, academicYear: 1 }, { unique: true });

export const MadrasaClass: Model<IClass> = mongoose.model<IClass>('Class', classSchema);
