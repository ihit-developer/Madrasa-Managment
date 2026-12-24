import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export interface IFeeCategory extends Document {
  _id: Types.ObjectId;
  madrasaId?: Types.ObjectId;
  name: string;
  code: string;
  description?: string;
  feeType: 'monthly' | 'one_time' | 'optional';
  defaultAmount?: number;
  status: 'active' | 'inactive';
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const feeCategorySchema = new Schema<IFeeCategory>(
  {
    madrasaId: { type: Schema.Types.ObjectId, ref: 'Madrasa', index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    code: { type: String, required: true, trim: true, uppercase: true, maxlength: 30 },
    description: { type: String, trim: true, maxlength: 250 },
    feeType: { type: String, enum: ['monthly', 'one_time', 'optional'], default: 'monthly' },
    defaultAmount: { type: Number, min: 0 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

feeCategorySchema.index({ madrasaId: 1, code: 1 }, { unique: true });

export const FeeCategory: Model<IFeeCategory> = mongoose.model<IFeeCategory>('FeeCategory', feeCategorySchema);
