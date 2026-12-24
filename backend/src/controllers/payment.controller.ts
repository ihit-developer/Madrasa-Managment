import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { FeeInvoice } from '../models/FeeInvoice';
import { Payment } from '../models/Payment';
import { Student } from '../models/Student';
import { Notification } from '../models/Notification';
import { recordAuditLog } from '../utils/audit.utils';

const getScope = (req: Request): Record<string, unknown> => {
  const scope: Record<string, unknown> = {};
  if (req.user?.madrasaId) scope.madrasaId = req.user.madrasaId;
  else if (req.user?._id) scope.createdBy = req.user._id;
  return scope;
};

const generateReceiptNumber = (): string => {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const suffix = Math.floor(10000 + Math.random() * 90000);
  return `RCP-${ym}-${suffix}`;
};

export const recordPayment = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const {
      invoiceId,
      amount,
      paymentMethod = 'cash',
      transactionReference,
      remarks,
      idempotencyKey,
      paymentDate,
    } = req.body;

    if (idempotencyKey) {
      const duplicate = await Payment.findOne({ idempotencyKey });
      if (duplicate) {
        res.status(200).json({
          success: true,
          message: 'Payment already recorded.',
          data: { payment: duplicate },
        });
        return;
      }
    }

    const payAmount = Number(amount);
    if (!invoiceId || Number.isNaN(payAmount) || payAmount <= 0) {
      throw new AppError('A valid invoiceId and positive payment amount are required.', 400);
    }

    const invoice = await FeeInvoice.findOne({ _id: invoiceId, ...getScope(req) });
    if (!invoice) throw new AppError('Invoice not found in your authorized scope.', 404);
    if (invoice.status === 'cancelled') throw new AppError('Cannot record payment for a cancelled invoice.', 400);
    if (invoice.balanceAmount <= 0 || invoice.status === 'paid') {
      throw new AppError('This invoice is already fully paid.', 400);
    }
    if (payAmount > invoice.balanceAmount) {
      throw new AppError(`Payment exceeds remaining balance (Rs. ${invoice.balanceAmount}).`, 400);
    }

    const resolvedDate = paymentDate ? new Date(String(paymentDate)) : new Date();
    if (Number.isNaN(resolvedDate.getTime())) {
      throw new AppError('Invalid payment date.', 400);
    }

    const payment = await Payment.create({
      madrasaId: req.user.madrasaId,
      studentId: invoice.studentId,
      studentName: invoice.studentName,
      admissionNumber: invoice.admissionNumber,
      invoiceId: invoice._id,
      invoiceNumber: invoice.invoiceNumber,
      receiptNumber: generateReceiptNumber(),
      amount: payAmount,
      currency: invoice.currency || 'PKR',
      paymentMethod,
      transactionReference: transactionReference?.trim() || undefined,
      paymentDate: resolvedDate,
      receivedBy: req.user._id,
      receivedByName: req.user.name,
      remarks: remarks?.trim() || undefined,
      status: 'completed',
      idempotencyKey: idempotencyKey || undefined,
    });

    invoice.paidAmount += payAmount;
    invoice.balanceAmount = Math.max(0, invoice.totalAmount - invoice.paidAmount);
    invoice.status = invoice.balanceAmount === 0 ? 'paid' : 'partial';
    await invoice.save();

    await recordAuditLog({
      req,
      action: 'PAYMENT_RECORDED',
      description: `Collected Rs. ${payAmount} (${paymentMethod}) for ${invoice.studentName} — Receipt ${payment.receiptNumber}`,
      entityType: 'payment',
      entityId: payment._id.toString(),
      madrasaId: invoice.madrasaId?.toString(),
    });

    res.status(201).json({
      success: true,
      message: `Payment recorded. Receipt: ${payment.receiptNumber}`,
      data: { payment, invoice },
    });
  } catch (error) {
    next(error);
  }
};

export const listPayments = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const scope: Record<string, unknown> = {};
    if (req.user?.madrasaId) scope.madrasaId = req.user.madrasaId;
    else if (req.user?._id) scope.receivedBy = req.user._id;

    const payments = await Payment.find(scope).sort({ paymentDate: -1 }).limit(100);
    const totalCollected = payments
      .filter((p) => p.status === 'completed')
      .reduce((sum, p) => sum + p.amount, 0);

    res.status(200).json({
      success: true,
      data: { payments, summary: { totalCollected, count: payments.length } },
    });
  } catch (error) {
    next(error);
  }
};

export const getPaymentReceipt = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) throw new AppError('Payment receipt not found.', 404);
    res.status(200).json({
      success: true,
      data: { receipt: payment },
    });
  } catch (error) {
    next(error);
  }
};

export const reversePayment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const { reason = 'Collected from wrong student' } = req.body as { reason?: string };

    const payment = await Payment.findById(req.params.id);
    if (!payment) throw new AppError('Payment not found.', 404);
    if (payment.status === 'reversed') {
      throw new AppError('Payment is already reversed.', 400);
    }

    const invoice = await FeeInvoice.findById(payment.invoiceId);
    if (!invoice) throw new AppError('Linked invoice not found.', 404);

    payment.status = 'reversed';
    payment.remarks = payment.remarks
      ? `${payment.remarks} | Reversed: ${reason}`
      : `Reversed: ${reason}`;
    await payment.save();

    invoice.paidAmount = Math.max(0, invoice.paidAmount - payment.amount);
    invoice.balanceAmount = Math.max(0, invoice.totalAmount - invoice.paidAmount);
    invoice.status =
      invoice.balanceAmount === 0
        ? 'paid'
        : invoice.paidAmount > 0
          ? 'partial'
          : 'unpaid';
    await invoice.save();

    await recordAuditLog({
      req,
      action: 'PAYMENT_REVERSED',
      description: `Reversed Rs. ${payment.amount} (${payment.receiptNumber}) for ${payment.studentName} — ${reason}`,
      entityType: 'payment',
      entityId: payment._id.toString(),
      madrasaId: invoice.madrasaId?.toString(),
    });

    // Notify student if they have a linked user account
    const studentDoc = await Student.findById(payment.studentId).select('userId madrasaId').lean();
    if (studentDoc?.userId) {
      await Notification.create({
        userId: studentDoc.userId,
        madrasaId: studentDoc.madrasaId || invoice.madrasaId,
        title: 'Payment Reversed',
        message: `Your payment of Rs. ${payment.amount} (${payment.receiptNumber}) was reversed. Reason: ${reason}`,
        type: 'fee',
        isRead: false,
      });
    }

    res.status(200).json({
      success: true,
      message: `Payment ${payment.receiptNumber} reversed. Invoice balance restored to Rs. ${invoice.balanceAmount}.`,
      data: { payment, invoice },
    });
  } catch (error) {
    next(error);
  }
};
