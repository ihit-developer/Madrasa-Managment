import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { Donation } from '../models/Donation';
import { Expense } from '../models/Expense';
import { Payment } from '../models/Payment';
import { recordAuditLog } from '../utils/audit.utils';

const getScope = (req: Request): Record<string, unknown> => {
  const scope: Record<string, unknown> = {};
  if (req.user?.madrasaId) scope.madrasaId = req.user.madrasaId;
  else if (req.user?._id) scope.createdBy = req.user._id;
  return scope;
};

const makeRef = (prefix: string): string => {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  return `${prefix}-${ym}-${Math.floor(10000 + Math.random() * 90000)}`;
};

export const getFinancialOverview = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const scope = getScope(req);
    const paymentScope: Record<string, unknown> = {};
    if (req.user?.madrasaId) paymentScope.madrasaId = req.user.madrasaId;
    else if (req.user?._id) paymentScope.receivedBy = req.user._id;

    const [expenses, donations, payments] = await Promise.all([
      Expense.find({ ...scope, status: 'completed' }).select('amount'),
      Donation.find({ ...scope, status: 'completed' }).select('amount restrictedPurpose'),
      Payment.find({ ...paymentScope, status: 'completed' }).select('amount'),
    ]);

    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const totalDonations = donations.reduce((sum, d) => sum + d.amount, 0);
    const restrictedDonations = donations
      .filter((d) => d.restrictedPurpose)
      .reduce((sum, d) => sum + d.amount, 0);
    const totalFeeCollections = payments.reduce((sum, p) => sum + p.amount, 0);
    const netCashMovement = totalFeeCollections + totalDonations - totalExpenses;

    res.status(200).json({
      success: true,
      data: {
        currency: 'PKR',
        totalFeeCollections,
        totalDonations,
        restrictedDonations,
        totalExpenses,
        netCashMovement,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const listExpenses = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const expenses = await Expense.find(getScope(req)).sort({ expenseDate: -1 }).limit(100);
    res.status(200).json({ success: true, data: { expenses } });
  } catch (error) {
    next(error);
  }
};

export const createExpense = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const { title, category, amount, paymentMethod = 'cash', vendorName, remarks } = req.body;
    const amt = Number(amount);
    if (!title?.trim() || !category?.trim() || Number.isNaN(amt) || amt <= 0) {
      throw new AppError('Title, category, and a positive amount are required.', 400);
    }

    const expense = await Expense.create({
      madrasaId: req.user.madrasaId,
      referenceNumber: makeRef('EXP'),
      title: String(title).trim(),
      category: String(category).trim(),
      amount: amt,
      currency: 'PKR',
      paymentMethod,
      vendorName: vendorName?.trim() || undefined,
      remarks: remarks?.trim() || undefined,
      status: 'completed',
      createdBy: req.user._id,
      createdByName: req.user.name,
    });

    await recordAuditLog({
      req,
      action: 'EXPENSE_RECORDED',
      description: `Recorded expense "${expense.title}" — Rs. ${expense.amount} (${expense.referenceNumber})`,
      entityType: 'expense',
      entityId: expense._id.toString(),
    });

    res.status(201).json({ success: true, message: `Expense recorded (${expense.referenceNumber}).`, data: { expense } });
  } catch (error) {
    next(error);
  }
};

export const listDonations = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const donations = await Donation.find(getScope(req)).sort({ donationDate: -1 }).limit(100);
    res.status(200).json({ success: true, data: { donations } });
  } catch (error) {
    next(error);
  }
};

export const createDonation = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const {
      category,
      donorName,
      isAnonymous = false,
      restrictedPurpose = false,
      amount,
      paymentMethod = 'cash',
      remarks,
    } = req.body;

    const amt = Number(amount);
    if (!category?.trim() || Number.isNaN(amt) || amt <= 0) {
      throw new AppError('Category and a positive amount are required.', 400);
    }

    const donation = await Donation.create({
      madrasaId: req.user.madrasaId,
      referenceNumber: makeRef('DON'),
      category: String(category).trim(),
      donorName: isAnonymous ? undefined : donorName?.trim() || undefined,
      isAnonymous: Boolean(isAnonymous),
      restrictedPurpose: Boolean(restrictedPurpose),
      amount: amt,
      currency: 'PKR',
      paymentMethod,
      remarks: remarks?.trim() || undefined,
      status: 'completed',
      createdBy: req.user._id,
      createdByName: req.user.name,
    });

    await recordAuditLog({
      req,
      action: 'DONATION_RECORDED',
      description: `Recorded ${donation.category} donation — Rs. ${donation.amount} (${donation.referenceNumber})`,
      entityType: 'donation',
      entityId: donation._id.toString(),
    });

    res.status(201).json({ success: true, message: `Donation recorded (${donation.referenceNumber}).`, data: { donation } });
  } catch (error) {
    next(error);
  }
};
