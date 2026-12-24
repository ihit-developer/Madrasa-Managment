import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export interface IFeeStructureItem {
  categoryId?: Types.ObjectId;
  categoryName: string;
  amount: number;
}

export interface IFeeStructure extends Document {
  _id: Types.ObjectId;
  madrasaId?: Types.ObjectId;
  name: string;
  academicYear: string;
  academicProgram?: string;
  items: IFeeStructureItem[];
  totalAmount: number;
  frequency: 'monthly' | 'one_time';
  status: 'active' | 'inactive';
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const feeStructureSchema = new Schema<IFeeStructure>(
  {
    madrasaId: { type: Schema.Types.ObjectId, ref: 'Madrasa', index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    academicYear: { type: String, required: true, trim: true, default: () => String(new Date().getFullYear()) },
    academicProgram: { type: String, trim: true },
    items: [
      {
        categoryId: { type: Schema.Types.ObjectId, ref: 'FeeCategory' },
        categoryName: { type: String, required: true, trim: true },
        amount: { type: Number, required: true, min: 0 },
      },
    ],
    totalAmount: { type: Number, required: true, min: 0 },
    frequency: { type: String, enum: ['monthly', 'one_time'], default: 'monthly' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

export const FeeStructure: Model<IFeeStructure> = mongoose.model<IFeeStructure>('FeeStructure', feeStructureSchema);
