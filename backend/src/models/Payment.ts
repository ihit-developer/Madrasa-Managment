import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type PaymentMethod = 'cash' | 'bank_transfer' | 'jazzcash' | 'easypaisa' | 'other';
export type PaymentStatus = 'completed' | 'reversed';

export interface IPayment extends Document {
  _id: Types.ObjectId;
  madrasaId?: Types.ObjectId;
  studentId: Types.ObjectId;
  studentName: string;
  admissionNumber: string;
  invoiceId: Types.ObjectId;
  invoiceNumber: string;
  receiptNumber: string;
  amount: number;
  currency: string;
  paymentMethod: PaymentMethod;
  transactionReference?: string;
  paymentDate: Date;
  receivedBy: Types.ObjectId;
  receivedByName: string;
  remarks?: string;
  status: PaymentStatus;
  idempotencyKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    madrasaId: { type: Schema.Types.ObjectId, ref: 'Madrasa', index: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    studentName: { type: String, required: true, trim: true },
    admissionNumber: { type: String, required: true, trim: true },
    invoiceId: { type: Schema.Types.ObjectId, ref: 'FeeInvoice', required: true, index: true },
    invoiceNumber: { type: String, required: true, trim: true },
    receiptNumber: { type: String, required: true, unique: true, trim: true, uppercase: true },
    amount: { type: Number, required: true, min: 1 },
    currency: { type: String, default: 'PKR' },
    paymentMethod: {
      type: String,
      enum: ['cash', 'bank_transfer', 'jazzcash', 'easypaisa', 'other'],
      default: 'cash',
      index: true,
    },
    transactionReference: { type: String, trim: true, maxlength: 100 },
    paymentDate: { type: Date, default: Date.now, index: true },
    receivedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    receivedByName: { type: String, required: true, trim: true },
    remarks: { type: String, trim: true, maxlength: 250 },
    status: { type: String, enum: ['completed', 'reversed'], default: 'completed', index: true },
    idempotencyKey: { type: String, trim: true, sparse: true, unique: true },
  },
  { timestamps: true },
);

paymentSchema.index({ madrasaId: 1, paymentDate: -1 });

export const Payment: Model<IPayment> = mongoose.model<IPayment>('Payment', paymentSchema);
