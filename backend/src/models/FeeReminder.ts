import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type ReminderType =
  | 'upcoming'
  | 'due_date'
  | 'overdue'
  | 'partial_payment'
  | 'payment_confirmation';

export interface IFeeReminder extends Document {
  _id: Types.ObjectId;
  madrasaId?: Types.ObjectId;
  studentId: Types.ObjectId;
  studentName: string;
  invoiceId: Types.ObjectId;
  invoiceNumber: string;
  billingPeriod: string;
  reminderType: ReminderType;
  balanceSnapshot: number;
  channel: 'in_app' | 'push' | 'sms' | 'whatsapp';
  message: string;
  status: 'sent' | 'skipped' | 'failed';
  idempotencyKey: string;
  sentBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const feeReminderSchema = new Schema<IFeeReminder>(
  {
    madrasaId: { type: Schema.Types.ObjectId, ref: 'Madrasa', index: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    studentName: { type: String, required: true, trim: true },
    invoiceId: { type: Schema.Types.ObjectId, ref: 'FeeInvoice', required: true, index: true },
    invoiceNumber: { type: String, required: true, trim: true },
    billingPeriod: { type: String, required: true, trim: true },
    reminderType: {
      type: String,
      enum: ['upcoming', 'due_date', 'overdue', 'partial_payment', 'payment_confirmation'],
      required: true,
    },
    balanceSnapshot: { type: Number, required: true, min: 0 },
    channel: {
      type: String,
      enum: ['in_app', 'push', 'sms', 'whatsapp'],
      default: 'in_app',
    },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    status: { type: String, enum: ['sent', 'skipped', 'failed'], default: 'sent', index: true },
    idempotencyKey: { type: String, required: true, unique: true },
    sentBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

export const FeeReminder: Model<IFeeReminder> = mongoose.model<IFeeReminder>(
  'FeeReminder',
  feeReminderSchema,
);
