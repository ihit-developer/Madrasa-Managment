import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { FeeInvoice } from '../models/FeeInvoice';
import { FeeReminder, ReminderType } from '../models/FeeReminder';
import { Notification } from '../models/Notification';
import { Student } from '../models/Student';
import { recordAuditLog } from '../utils/audit.utils';

const getScope = (req: Request): Record<string, unknown> => {
  const scope: Record<string, unknown> = {};
  if (req.user?.madrasaId) scope.madrasaId = req.user.madrasaId;
  return scope;
};

export const getFeeReminderDashboard = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const scope = getScope(req);
    const now = new Date();

    const activeStudents = await Student.find(scope).select('_id');
    const validStudentIds = activeStudents.map((s) => s._id);

    const [unpaidInvoices, recentReminders] = await Promise.all([
      FeeInvoice.find({
        ...scope,
        studentId: { $in: validStudentIds },
        status: { $in: ['unpaid', 'partial', 'overdue'] },
        balanceAmount: { $gt: 0 },
      }).sort({ dueDate: 1 }),
      FeeReminder.find({
        ...scope,
        studentId: { $in: validStudentIds },
      })
        .sort({ createdAt: -1 })
        .limit(50),
    ]);

    const overdue = unpaidInvoices.filter((inv) => inv.dueDate < now);
    const upcoming = unpaidInvoices.filter((inv) => inv.dueDate >= now);

    res.status(200).json({
      success: true,
      data: {
        channels: { inApp: true, push: false, sms: false, whatsapp: false },
        counts: {
          overdueCount: overdue.length,
          upcomingCount: upcoming.length,
          remindersSent: recentReminders.filter((r) => r.status === 'sent').length,
        },
        unpaidInvoices,
        recentReminders,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const sendFeeReminder = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const { invoiceId, reminderType } = req.body as {
      invoiceId: string;
      reminderType?: ReminderType;
    };

    const invoice = await FeeInvoice.findById(invoiceId);
    if (!invoice) throw new AppError('Invoice not found.', 404);
    if (invoice.status === 'paid' || invoice.status === 'cancelled' || invoice.balanceAmount <= 0) {
      throw new AppError('Reminder skipped: invoice is already paid or cancelled.', 400);
    }

    const type: ReminderType =
      reminderType ||
      (invoice.status === 'partial'
        ? 'partial_payment'
        : invoice.dueDate < new Date()
          ? 'overdue'
          : 'upcoming');

    const dayKey = new Date().toISOString().slice(0, 10);
    const idempotencyKey = `${invoice._id.toString()}:${type}:${dayKey}`;

    const existing = await FeeReminder.findOne({ idempotencyKey });
    if (existing) {
      res.status(200).json({
        success: true,
        message: 'A reminder of this type was already sent today for this invoice.',
        data: { reminder: existing },
      });
      return;
    }

    const message =
      type === 'overdue'
        ? `Assalam-o-Alaikum. Your fee payment for ${invoice.billingPeriod} is overdue. Remaining balance: Rs. ${invoice.balanceAmount}.`
        : `Assalam-o-Alaikum. Your Madrasa fee for ${invoice.billingPeriod} has a remaining balance of Rs. ${invoice.balanceAmount}. Due: ${invoice.dueDate.toISOString().slice(0, 10)}.`;

    const reminder = await FeeReminder.create({
      madrasaId: req.user.madrasaId,
      studentId: invoice.studentId,
      studentName: invoice.studentName,
      invoiceId: invoice._id,
      invoiceNumber: invoice.invoiceNumber,
      billingPeriod: invoice.billingPeriod,
      reminderType: type,
      balanceSnapshot: invoice.balanceAmount,
      channel: 'in_app',
      message,
      status: 'sent',
      idempotencyKey,
      sentBy: req.user._id,
    });

    // If student has a linked User account, create in-app Notification (Module 14)
    const student = await Student.findById(invoice.studentId).select('userId');
    if (!student) {
      throw new AppError('Student record no longer exists. Cannot send reminder.', 404);
    }
    if (student?.userId) {
      await Notification.create({
        madrasaId: req.user.madrasaId,
        recipientUserId: student.userId,
        type: 'fee',
        title: type === 'overdue' ? 'Overdue Fee Reminder' : 'Fee Reminder',
        message,
        priority: type === 'overdue' ? 'important' : 'normal',
        relatedEntityId: invoice._id.toString(),
      });
    }

    await recordAuditLog({
      req,
      action: 'FEE_REMINDER_SENT',
      description: `Sent ${type} reminder for ${invoice.studentName} (${invoice.invoiceNumber}, Rs. ${invoice.balanceAmount})`,
      entityType: 'fee_reminder',
      entityId: reminder._id.toString(),
    });

    res.status(201).json({
      success: true,
      message: `In-app reminder sent to ${invoice.studentName}.`,
      data: { reminder },
    });
  } catch (error) {
    next(error);
  }
};
