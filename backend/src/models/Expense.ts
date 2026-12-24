import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export interface IExpense extends Document {
  _id: Types.ObjectId;
  madrasaId?: Types.ObjectId;
  referenceNumber: string;
  title: string;
  category: string;
  amount: number;
  currency: string;
  expenseDate: Date;
  paymentMethod: 'cash' | 'bank_transfer' | 'jazzcash' | 'easypaisa' | 'cheque' | 'other';
  vendorName?: string;
  remarks?: string;
  status: 'completed' | 'reversed';
  createdBy: Types.ObjectId;
  createdByName: string;
  createdAt: Date;
  updatedAt: Date;
}

const expenseSchema = new Schema<IExpense>(
  {
    madrasaId: { type: Schema.Types.ObjectId, ref: 'Madrasa', index: true },
    referenceNumber: { type: String, required: true, unique: true, trim: true, uppercase: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    amount: { type: Number, required: true, min: 1 },
    currency: { type: String, default: 'PKR' },
    expenseDate: { type: Date, default: Date.now, index: true },
    paymentMethod: {
      type: String,
      enum: ['cash', 'bank_transfer', 'jazzcash', 'easypaisa', 'cheque', 'other'],
      default: 'cash',
    },
    vendorName: { type: String, trim: true, maxlength: 120 },
    remarks: { type: String, trim: true, maxlength: 300 },
    status: { type: String, enum: ['completed', 'reversed'], default: 'completed', index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    createdByName: { type: String, required: true, trim: true },
  },
  { timestamps: true },
);

export const Expense: Model<IExpense> = mongoose.model<IExpense>('Expense', expenseSchema);
