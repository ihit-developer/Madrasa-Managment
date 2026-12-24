import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export interface IAcademicProgram extends Document {
  _id: Types.ObjectId;
  madrasaId?: Types.ObjectId;
  name: string;
  code: string;
  description?: string;
  duration?: string;
  category: string;
  status: 'active' | 'inactive';
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const academicProgramSchema = new Schema<IAcademicProgram>(
  {
    madrasaId: { type: Schema.Types.ObjectId, ref: 'Madrasa', index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    code: { type: String, required: true, trim: true, uppercase: true, maxlength: 30 },
    description: { type: String, trim: true, maxlength: 300 },
    duration: { type: String, trim: true, maxlength: 60 },
    category: { type: String, trim: true, default: 'quranic' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

academicProgramSchema.index({ madrasaId: 1, code: 1 }, { unique: true });

export const AcademicProgram: Model<IAcademicProgram> = mongoose.model<IAcademicProgram>(
  'AcademicProgram',
  academicProgramSchema,
);
