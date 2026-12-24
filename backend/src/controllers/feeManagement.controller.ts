import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { FeeCategory } from '../models/FeeCategory';
import { FeeInvoice } from '../models/FeeInvoice';
import { FeeStructure } from '../models/FeeStructure';
import { MadrasaSettings } from '../models/MadrasaSettings';
import { Student } from '../models/Student';
import { recordAuditLog } from '../utils/audit.utils';

const getOwnerKey = (req: Request): string =>
  req.user?.madrasaId ? `madrasa:${req.user.madrasaId.toString()}` : 'default';

const getOrCreateSettings = async (ownerKey: string, madrasaId?: unknown) => {
  let settings = await MadrasaSettings.findOne({ ownerKey });
  if (!settings) {
    settings = await MadrasaSettings.create({
      ownerKey,
      madrasaId: madrasaId as never,
    });
  }
  return settings;
};

export const getCategoryTuitionFees = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const settings = await getOrCreateSettings(getOwnerKey(req), req.user?.madrasaId);
    res.status(200).json({
      success: true,
      data: {
        rates: settings.feeSettings.categoryTuitionFees ?? {
          hifz: 0,
          nazra: 0,
          qaida: 0,
          other: 0,
        },
        defaultDueDay: settings.feeSettings.defaultDueDay ?? 10,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateCategoryTuitionFees = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const { hifz, nazra, qaida, other, defaultDueDay } = req.body as {
      hifz?: number;
      nazra?: number;
      qaida?: number;
      other?: number;
      defaultDueDay?: number;
    };

    const settings = await getOrCreateSettings(getOwnerKey(req), req.user.madrasaId);

    const parseRate = (val: unknown, fallback: number): number => {
      if (val === undefined) return fallback;
      const n = Number(val);
      if (Number.isNaN(n) || n < 0) {
        throw new AppError('Tuition fee rates must be non-negative numbers.', 400);
      }
      return n;
    };

    const current = settings.feeSettings.categoryTuitionFees ?? {
      hifz: 0,
      nazra: 0,
      qaida: 0,
      other: 0,
    };

    settings.feeSettings.categoryTuitionFees = {
      hifz: parseRate(hifz, current.hifz),
      nazra: parseRate(nazra, current.nazra),
      qaida: parseRate(qaida, current.qaida),
      other: parseRate(other, current.other),
    };

    if (defaultDueDay !== undefined) {
      const day = Number(defaultDueDay);
      if (Number.isNaN(day) || day < 1 || day > 28) {
        throw new AppError('Default due day must be between 1 and 28.', 400);
      }
      settings.feeSettings.defaultDueDay = day;
    }

    settings.updatedBy = req.user._id;
    await settings.save();

    await recordAuditLog({
      req,
      action: 'TUITION_FEE_RATES_UPDATED',
      description: `Updated category tuition fees (Hifz: ${settings.feeSettings.categoryTuitionFees.hifz}, Nazra: ${settings.feeSettings.categoryTuitionFees.nazra}, Qaida: ${settings.feeSettings.categoryTuitionFees.qaida}, Other: ${settings.feeSettings.categoryTuitionFees.other})`,
      entityType: 'madrasa_settings',
      entityId: settings._id.toString(),
    });

    res.status(200).json({
      success: true,
      message: 'Category tuition fees saved.',
      data: {
        rates: settings.feeSettings.categoryTuitionFees,
        defaultDueDay: settings.feeSettings.defaultDueDay,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getScope = (req: Request): Record<string, unknown> => {
  const scope: Record<string, unknown> = {};
  if (req.user?.madrasaId) scope.madrasaId = req.user.madrasaId;
  else if (req.user?._id) scope.createdBy = req.user._id;
  return scope;
};

const generateInvoiceNumber = (billingPeriod: string): string => {
  const suffix = Math.floor(10000 + Math.random() * 90000);
  return `INV-${billingPeriod.replace('-', '')}-${suffix}`;
};

export const listFeeCategories = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const categories = await FeeCategory.find(getScope(req)).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { categories } });
  } catch (error) {
    next(error);
  }
};

export const createFeeCategory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const { name, code, description, feeType, defaultAmount } = req.body;
    if (!name || !code) throw new AppError('Category name and code are required.', 400);

    const category = await FeeCategory.create({
      madrasaId: req.user.madrasaId,
      name: String(name).trim(),
      code: String(code).trim().toUpperCase(),
      description: description?.trim() || undefined,
      feeType: feeType || 'monthly',
      defaultAmount: defaultAmount !== undefined ? Number(defaultAmount) : undefined,
      status: 'active',
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, message: 'Fee category created.', data: { category } });
  } catch (error) {
    next(error);
  }
};

export const listFeeStructures = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const structures = await FeeStructure.find(getScope(req)).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { structures } });
  } catch (error) {
    next(error);
  }
};

export const createFeeStructure = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const { name, academicYear, academicProgram, items, frequency } = req.body;
    if (!name || !Array.isArray(items) || items.length === 0) {
      throw new AppError('Structure name and at least one fee item are required.', 400);
    }

    const totalAmount = items.reduce((sum: number, item: { amount: number }) => {
      const amt = Number(item.amount);
      if (Number.isNaN(amt) || amt < 0) throw new AppError('Invalid fee item amount.', 400);
      return sum + amt;
    }, 0);

    const structure = await FeeStructure.create({
      madrasaId: req.user.madrasaId,
      name: String(name).trim(),
      academicYear: academicYear?.trim() || String(new Date().getFullYear()),
      academicProgram: academicProgram?.trim() || undefined,
      items: items.map((i: { categoryName: string; amount: number }) => ({
        categoryName: String(i.categoryName).trim(),
        amount: Number(i.amount),
      })),
      totalAmount,
      frequency: frequency || 'monthly',
      status: 'active',
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, message: 'Fee structure created.', data: { structure } });
  } catch (error) {
    next(error);
  }
};

export const generateMonthlyInvoices = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const { billingPeriod, feeAmount, dueDate } = req.body;
    const categoryName = 'Tuition Fee';

    if (!billingPeriod || !/^\d{4}-\d{2}$/.test(String(billingPeriod))) {
      throw new AppError('billingPeriod must be in YYYY-MM format.', 400);
    }

    const settings = await getOrCreateSettings(getOwnerKey(req), req.user.madrasaId);
    const rates = settings.feeSettings.categoryTuitionFees ?? {
      hifz: 0,
      nazra: 0,
      qaida: 0,
      other: 0,
    };
    const overrideAmount = feeAmount !== undefined && String(feeAmount).trim() !== '' ? Number(feeAmount) : null;
    if (overrideAmount !== null && (Number.isNaN(overrideAmount) || overrideAmount <= 0)) {
      throw new AppError('Override feeAmount must be a positive number.', 400);
    }

    const students = await Student.find({ ...getScope(req), status: 'active' });
    const [year, month] = String(billingPeriod).split('-').map(Number);
    const dueDay = settings.feeSettings.defaultDueDay ?? 10;
    const parsedDueDate = dueDate ? new Date(dueDate) : new Date(year, month - 1, dueDay);

    let createdCount = 0;
    let skippedCount = 0;

    for (const student of students) {
      const exists = await FeeInvoice.findOne({
        studentId: student._id,
        billingPeriod,
        status: { $ne: 'cancelled' },
      });
      if (exists) {
        skippedCount += 1;
        continue;
      }

      const program = student.academicProgram || 'other';
      const rateAmount =
        overrideAmount ??
        (program === 'hifz'
          ? rates.hifz
          : program === 'nazra'
            ? rates.nazra
            : program === 'qaida'
              ? rates.qaida
              : rates.other);

      if (!rateAmount || rateAmount <= 0) {
        skippedCount += 1;
        continue;
      }

      await FeeInvoice.create({
        madrasaId: req.user.madrasaId,
        studentId: student._id,
        studentName: student.fullName,
        admissionNumber: student.admissionNumber,
        invoiceNumber: generateInvoiceNumber(billingPeriod),
        billingPeriod,
        itemsSnapshot: [{ categoryName: `${categoryName} (${program.toUpperCase()})`, amount: rateAmount }],
        subtotal: rateAmount,
        discountAmount: 0,
        lateFeeAmount: 0,
        totalAmount: rateAmount,
        paidAmount: 0,
        balanceAmount: rateAmount,
        currency: 'PKR',
        issueDate: new Date(),
        dueDate: parsedDueDate,
        status: 'unpaid',
        createdBy: req.user._id,
      });
      createdCount += 1;
    }

    await recordAuditLog({
      req,
      action: 'MONTHLY_FEES_GENERATED',
      description: `Generated ${createdCount} tuition invoice(s) for ${billingPeriod} (${skippedCount} skipped)`,
      entityType: 'fee_invoice',
    });

    res.status(201).json({
      success: true,
      message: `Generated ${createdCount} invoice(s); ${skippedCount} skipped.`,
      data: { billingPeriod, createdCount, skippedCount },
    });
  } catch (error) {
    next(error);
  }
};

export const runAutoMonthlyFeeGeneration = async (): Promise<void> => {
  try {
    const now = new Date();
    // Automatically run on the 1st of every month
    if (now.getDate() !== 1) return;

    const billingPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const allSettings = await MadrasaSettings.find({});

    for (const settings of allSettings) {
      const rates = settings.feeSettings?.categoryTuitionFees;
      if (!rates) continue;

      const filter: Record<string, unknown> = { status: 'active' };
      if (settings.madrasaId) filter.madrasaId = settings.madrasaId;
      const students = await Student.find(filter);

      const dueDay = settings.feeSettings?.defaultDueDay ?? 10;
      const dueDate = new Date(now.getFullYear(), now.getMonth(), dueDay);

      let created = 0;
      for (const student of students) {
        const exists = await FeeInvoice.findOne({
          studentId: student._id,
          billingPeriod,
          status: { $ne: 'cancelled' },
        });
        if (exists) continue;

        const program = student.academicProgram || 'other';
        const amount =
          program === 'hifz'
            ? rates.hifz
            : program === 'nazra'
              ? rates.nazra
              : program === 'qaida'
                ? rates.qaida
                : rates.other;

        if (!amount || amount <= 0) continue;

        await FeeInvoice.create({
          madrasaId: settings.madrasaId,
          studentId: student._id,
          studentName: student.fullName,
          admissionNumber: student.admissionNumber,
          invoiceNumber: generateInvoiceNumber(billingPeriod),
          billingPeriod,
          itemsSnapshot: [{ categoryName: `Tuition Fee (${program.toUpperCase()})`, amount }],
          subtotal: amount,
          discountAmount: 0,
          lateFeeAmount: 0,
          totalAmount: amount,
          paidAmount: 0,
          balanceAmount: amount,
          currency: 'PKR',
          issueDate: now,
          dueDate,
          status: 'unpaid',
          createdBy: student.createdBy,
        });
        created += 1;
      }

      if (created > 0) {
        console.log(`[AutoFee] Generated ${created} invoice(s) for ${billingPeriod} (${settings.ownerKey})`);
      }
    }
  } catch (error) {
    console.error('[AutoFee] Failed:', error instanceof Error ? error.message : error);
  }
};

export const listInvoices = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const scope = getScope(req);
    const activeStudents = await Student.find(scope).select('_id');
    const validStudentIds = activeStudents.map((s) => s._id);

    const filter: Record<string, unknown> = {
      ...scope,
      studentId: { $in: validStudentIds },
    };
    if (typeof req.query.status === 'string' && req.query.status !== 'all') {
      filter.status = req.query.status;
    }
    if (typeof req.query.billingPeriod === 'string' && req.query.billingPeriod.trim()) {
      filter.billingPeriod = req.query.billingPeriod.trim();
    }

    const invoices = await FeeInvoice.find(filter).sort({ createdAt: -1 }).limit(200);
    const totalInvoiced = invoices
      .filter((i) => i.status !== 'cancelled')
      .reduce((sum, i) => sum + i.totalAmount, 0);
    const totalPending = invoices
      .filter((i) => i.status === 'unpaid' || i.status === 'partial' || i.status === 'overdue')
      .reduce((sum, i) => sum + i.balanceAmount, 0);

    res.status(200).json({
      success: true,
      data: { invoices, summary: { totalInvoiced, totalPending, count: invoices.length } },
    });
  } catch (error) {
    next(error);
  }
};

export const cancelInvoice = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const invoice = await FeeInvoice.findOne({ _id: req.params.id, ...getScope(req) });
    if (!invoice) throw new AppError('Invoice not found.', 404);
    if (invoice.status === 'cancelled') throw new AppError('Invoice is already cancelled.', 400);

    invoice.status = 'cancelled';
    invoice.balanceAmount = 0;
    await invoice.save();

    await recordAuditLog({
      req,
      action: 'INVOICE_CANCELLED',
      description: `Cancelled invoice ${invoice.invoiceNumber} for ${invoice.studentName}`,
      entityType: 'fee_invoice',
      entityId: invoice._id.toString(),
    });

    res.status(200).json({ success: true, message: 'Invoice cancelled.', data: { invoice } });
  } catch (error) {
    next(error);
  }
};

export const updateInvoice = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const invoice = await FeeInvoice.findOne({ _id: req.params.id, ...getScope(req) });
    if (!invoice) throw new AppError('Invoice not found.', 404);
    if (invoice.status === 'cancelled') {
      throw new AppError('Cannot edit a cancelled invoice.', 400);
    }

    const { totalAmount, dueDate } = req.body as { totalAmount?: number; dueDate?: string };

    if (totalAmount !== undefined) {
      const amount = Number(totalAmount);
      if (Number.isNaN(amount) || amount <= 0) {
        throw new AppError('A valid positive tuition fee amount is required.', 400);
      }
      if (amount < invoice.paidAmount) {
        throw new AppError(
          `New amount cannot be less than already paid amount (Rs. ${invoice.paidAmount}).`,
          400,
        );
      }
      invoice.subtotal = amount;
      invoice.totalAmount = amount;
      invoice.itemsSnapshot = [{ categoryName: 'Tuition Fee', amount }];
      invoice.balanceAmount = Math.max(0, amount - invoice.paidAmount);
      invoice.status =
        invoice.balanceAmount === 0 ? 'paid' : invoice.paidAmount > 0 ? 'partial' : 'unpaid';
    }

    if (dueDate) {
      const parsed = new Date(dueDate);
      if (Number.isNaN(parsed.getTime())) {
        throw new AppError('Invalid due date.', 400);
      }
      invoice.dueDate = parsed;
    }

    await invoice.save();

    await recordAuditLog({
      req,
      action: 'INVOICE_UPDATED',
      description: `Updated invoice ${invoice.invoiceNumber} for ${invoice.studentName} to Rs. ${invoice.totalAmount}`,
      entityType: 'fee_invoice',
      entityId: invoice._id.toString(),
    });

    res.status(200).json({ success: true, message: 'Invoice updated.', data: { invoice } });
  } catch (error) {
    next(error);
  }
};

export const deleteInvoice = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const invoice = await FeeInvoice.findOne({ _id: req.params.id, ...getScope(req) });
    if (!invoice) throw new AppError('Invoice not found.', 404);
    if (invoice.paidAmount > 0) {
      throw new AppError(
        'Cannot delete an invoice that already has payments. Cancel it instead.',
        400,
      );
    }

    await FeeInvoice.deleteOne({ _id: invoice._id });

    await recordAuditLog({
      req,
      action: 'INVOICE_DELETED',
      description: `Deleted unpaid invoice ${invoice.invoiceNumber} for ${invoice.studentName}`,
      entityType: 'fee_invoice',
      entityId: invoice._id.toString(),
    });

    res.status(200).json({ success: true, message: 'Invoice deleted.' });
  } catch (error) {
    next(error);
  }
};
