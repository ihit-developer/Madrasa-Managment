import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export interface ISubscriptionPlan extends Document {
  _id: Types.ObjectId;
  name: string;
  code: string;
  description?: string;
  monthlyPrice: number;
  yearlyPrice: number;
  currency: string;
  maxTeachers?: number;
  maxStudents?: number;
  trialDurationDays: number;
  features: string[];
  status: 'active' | 'inactive';
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const subscriptionPlanSchema = new Schema<ISubscriptionPlan>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    code: { type: String, required: true, unique: true, trim: true, uppercase: true, maxlength: 30 },
    description: { type: String, trim: true, maxlength: 300 },
    monthlyPrice: { type: Number, required: true, min: 0 },
    yearlyPrice: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'PKR' },
    maxTeachers: { type: Number, min: 1 },
    maxStudents: { type: Number, min: 1 },
    trialDurationDays: { type: Number, default: 14, min: 0 },
    features: { type: [String], default: [] },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

export const SubscriptionPlan: Model<ISubscriptionPlan> = mongoose.model<ISubscriptionPlan>(
  'SubscriptionPlan',
  subscriptionPlanSchema,
);

export type SubscriptionStatus =
  | 'trial'
  | 'pending_payment'
  | 'active'
  | 'grace_period'
  | 'expired'
  | 'suspended'
  | 'cancelled';

export interface IMadrasaSubscription extends Document {
  _id: Types.ObjectId;
  madrasaId?: Types.ObjectId;
  madrasaName: string;
  planId: Types.ObjectId;
  planNameSnapshot: string;
  priceSnapshot: number;
  billingCycle: 'monthly' | 'yearly';
  startDate: Date;
  endDate: Date;
  status: SubscriptionStatus;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const madrasaSubscriptionSchema = new Schema<IMadrasaSubscription>(
  {
    madrasaId: { type: Schema.Types.ObjectId, ref: 'Madrasa', index: true },
    madrasaName: { type: String, required: true, trim: true },
    planId: { type: Schema.Types.ObjectId, ref: 'SubscriptionPlan', required: true },
    planNameSnapshot: { type: String, required: true },
    priceSnapshot: { type: Number, required: true, min: 0 },
    billingCycle: { type: String, enum: ['monthly', 'yearly'], default: 'monthly' },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date, required: true, index: true },
    status: {
      type: String,
      enum: ['trial', 'pending_payment', 'active', 'grace_period', 'expired', 'suspended', 'cancelled'],
      default: 'trial',
      index: true,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

export const MadrasaSubscription: Model<IMadrasaSubscription> = mongoose.model<IMadrasaSubscription>(
  'MadrasaSubscription',
  madrasaSubscriptionSchema,
);
