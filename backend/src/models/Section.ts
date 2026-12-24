import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export interface ISection extends Document {
  _id: Types.ObjectId;
  madrasaId?: Types.ObjectId;
  classId: Types.ObjectId;
  name: string;
  code: string;
  capacity?: number;
  assignedTeacherIds: Types.ObjectId[];
  status: 'active' | 'inactive';
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const sectionSchema = new Schema<ISection>(
  {
    madrasaId: { type: Schema.Types.ObjectId, ref: 'Madrasa', index: true },
    classId: { type: Schema.Types.ObjectId, ref: 'Class', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    code: { type: String, required: true, trim: true, uppercase: true, maxlength: 30 },
    capacity: { type: Number, min: 1 },
    assignedTeacherIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

sectionSchema.index({ classId: 1, code: 1 }, { unique: true });

export const Section: Model<ISection> = mongoose.model<ISection>('Section', sectionSchema);
