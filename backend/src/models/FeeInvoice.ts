import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type InvoiceStatus = 'draft' | 'unpaid' | 'partial' | 'paid' | 'overdue' | 'cancelled';

export interface IFeeInvoice extends Document {
  _id: Types.ObjectId;
  madrasaId?: Types.ObjectId;
  studentId: Types.ObjectId;
  studentName: string;
  admissionNumber: string;
  invoiceNumber: string;
  feeStructureId?: Types.ObjectId;
  billingPeriod: string;
  itemsSnapshot: Array<{ categoryName: string; amount: number }>;
  subtotal: number;
  discountAmount: number;
  lateFeeAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  currency: string;
  issueDate: Date;
  dueDate: Date;
  status: InvoiceStatus;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const feeInvoiceSchema = new Schema<IFeeInvoice>(
  {
    madrasaId: { type: Schema.Types.ObjectId, ref: 'Madrasa', index: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    studentName: { type: String, required: true, trim: true },
    admissionNumber: { type: String, required: true, trim: true },
    invoiceNumber: { type: String, required: true, unique: true, trim: true, uppercase: true },
    feeStructureId: { type: Schema.Types.ObjectId, ref: 'FeeStructure' },
    billingPeriod: { type: String, required: true, trim: true }, // e.g., "2027-01"
    itemsSnapshot: [
      {
        categoryName: { type: String, required: true },
        amount: { type: Number, required: true, min: 0 },
      },
    ],
    subtotal: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    lateFeeAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    balanceAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'PKR' },
    issueDate: { type: Date, default: Date.now },
    dueDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ['draft', 'unpaid', 'partial', 'paid', 'overdue', 'cancelled'],
      default: 'unpaid',
      index: true,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

// Prevent duplicate monthly invoices for the same student and billing period
feeInvoiceSchema.index(
  { studentId: 1, billingPeriod: 1 },
  { unique: true, partialFilterExpression: { status: { $ne: 'cancelled' } } },
);

export const FeeInvoice: Model<IFeeInvoice> = mongoose.model<IFeeInvoice>('FeeInvoice', feeInvoiceSchema);
