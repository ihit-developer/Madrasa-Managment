import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export interface IDonation extends Document {
  _id: Types.ObjectId;
  madrasaId?: Types.ObjectId;
  referenceNumber: string;
  category: string;
  donorName?: string;
  isAnonymous: boolean;
  restrictedPurpose: boolean;
  amount: number;
  currency: string;
  donationDate: Date;
  paymentMethod: 'cash' | 'bank_transfer' | 'jazzcash' | 'easypaisa' | 'cheque' | 'other';
  remarks?: string;
  status: 'completed' | 'reversed';
  createdBy: Types.ObjectId;
  createdByName: string;
  createdAt: Date;
  updatedAt: Date;
}

const donationSchema = new Schema<IDonation>(
  {
    madrasaId: { type: Schema.Types.ObjectId, ref: 'Madrasa', index: true },
    referenceNumber: { type: String, required: true, unique: true, trim: true, uppercase: true },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    donorName: { type: String, trim: true, maxlength: 120 },
    isAnonymous: { type: Boolean, default: false },
    restrictedPurpose: { type: Boolean, default: false },
    amount: { type: Number, required: true, min: 1 },
    currency: { type: String, default: 'PKR' },
    donationDate: { type: Date, default: Date.now, index: true },
    paymentMethod: {
      type: String,
      enum: ['cash', 'bank_transfer', 'jazzcash', 'easypaisa', 'cheque', 'other'],
      default: 'cash',
    },
    remarks: { type: String, trim: true, maxlength: 300 },
    status: { type: String, enum: ['completed', 'reversed'], default: 'completed', index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    createdByName: { type: String, required: true, trim: true },
  },
  { timestamps: true },
);

export const Donation: Model<IDonation> = mongoose.model<IDonation>('Donation', donationSchema);
