import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export interface IMadrasaSettings extends Document {
  _id: Types.ObjectId;
  madrasaId?: Types.ObjectId;
  ownerKey: string;
  profile: {
    name: string;
    registrationNumber?: string;
    address?: string;
    city?: string;
    contactNumber?: string;
    officialEmail?: string;
    principalName?: string;
  };
  branding: {
    primaryColor: string;
    secondaryColor: string;
    receiptFooter?: string;
  };
  feeSettings: {
    defaultCurrency: string;
    defaultDueDay: number;
    lateFeeEnabled: boolean;
    lateFeeAmount: number;
    partialPaymentAllowed: boolean;
    categoryTuitionFees: {
      hifz: number;
      nazra: number;
      qaida: number;
      other: number;
    };
  };
  attendanceSettings: {
    timezone: string;
    workingDays: string[];
    correctionWindowDays: number;
  };
  regionalSettings: {
    language: 'en' | 'ur';
    timezone: string;
    dateFormat: string;
  };
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const madrasaSettingsSchema = new Schema<IMadrasaSettings>(
  {
    madrasaId: { type: Schema.Types.ObjectId, ref: 'Madrasa', index: true },
    ownerKey: { type: String, required: true, unique: true },
    profile: {
      name: { type: String, default: 'Madrasa Management', trim: true },
      registrationNumber: { type: String, trim: true },
      address: { type: String, trim: true },
      city: { type: String, trim: true },
      contactNumber: { type: String, trim: true },
      officialEmail: { type: String, trim: true },
      principalName: { type: String, trim: true },
    },
    branding: {
      primaryColor: { type: String, default: '#166534' },
      secondaryColor: { type: String, default: '#D4AF37' },
      receiptFooter: { type: String, trim: true, default: 'JazakAllah Khair for your timely payment.' },
    },
    feeSettings: {
      defaultCurrency: { type: String, default: 'PKR' },
      defaultDueDay: { type: Number, default: 10, min: 1, max: 28 },
      lateFeeEnabled: { type: Boolean, default: false },
      lateFeeAmount: { type: Number, default: 0, min: 0 },
      partialPaymentAllowed: { type: Boolean, default: true },
      categoryTuitionFees: {
        hifz: { type: Number, default: 0, min: 0 },
        nazra: { type: Number, default: 0, min: 0 },
        qaida: { type: Number, default: 0, min: 0 },
        other: { type: Number, default: 0, min: 0 },
      },
    },
    attendanceSettings: {
      timezone: { type: String, default: 'Asia/Karachi' },
      workingDays: {
        type: [String],
        default: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
      },
      correctionWindowDays: { type: Number, default: 3, min: 0, max: 30 },
    },
    regionalSettings: {
      language: { type: String, enum: ['en', 'ur'], default: 'en' },
      timezone: { type: String, default: 'Asia/Karachi' },
      dateFormat: { type: String, default: 'DD/MM/YYYY' },
    },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

export const MadrasaSettings: Model<IMadrasaSettings> = mongoose.model<IMadrasaSettings>(
  'MadrasaSettings',
  madrasaSettingsSchema,
);
