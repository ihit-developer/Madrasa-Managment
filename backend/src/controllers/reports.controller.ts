import { NextFunction, Request, Response } from 'express';
import { AcademicProgress } from '../models/AcademicProgress';
import { Announcement } from '../models/Announcement';
import { Attendance } from '../models/Attendance';
import { Donation } from '../models/Donation';
import { Expense } from '../models/Expense';
import { FeeInvoice } from '../models/FeeInvoice';
import { Payment } from '../models/Payment';
import { Student } from '../models/Student';

const getScope = (req: Request): Record<string, unknown> => {
  const scope: Record<string, unknown> = {};
  if (req.user?.madrasaId) scope.madrasaId = req.user.madrasaId;
  return scope;
};

const safeCsvCell = (value: unknown): string => {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
};

export const getTeacherReportsOverview = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const scope = getScope(req);
    const activeStudentsList = await Student.find(scope).select('_id');
    const validStudentIds = activeStudentsList.map((s) => s._id);

    // Optional month/year filter (e.g., ?year=2026&month=12)
    const yearParam = Number(req.query.year);
    const monthParam = Number(req.query.month);
    const hasMonthFilter =
      !Number.isNaN(yearParam) &&
      yearParam >= 2000 &&
      !Number.isNaN(monthParam) &&
      monthParam >= 1 &&
      monthParam <= 12;

    const periodPrefix = hasMonthFilter
      ? `${yearParam}-${String(monthParam).padStart(2, '0')}`
      : null;

    const dateStart = hasMonthFilter ? new Date(yearParam, monthParam - 1, 1) : null;
    const dateEnd = hasMonthFilter ? new Date(yearParam, monthParam, 1) : null;

    const invoiceFilter: Record<string, unknown> = {
      ...scope,
      studentId: { $in: validStudentIds },
      status: { $ne: 'cancelled' },
    };
    const paymentFilter: Record<string, unknown> = {
      ...scope,
      studentId: { $in: validStudentIds },
      status: 'completed',
    };
    const attendanceFilter: Record<string, unknown> = {
      ...scope,
      studentId: { $in: validStudentIds },
    };
    const lessonFilter: Record<string, unknown> = {
      ...scope,
      studentId: { $in: validStudentIds },
    };
    const expenseFilter: Record<string, unknown> = { ...scope, status: 'completed' };
    const donationFilter: Record<string, unknown> = { ...scope, status: 'completed' };
    const announcementFilter: Record<string, unknown> = { ...scope };

    if (periodPrefix && dateStart && dateEnd) {
      invoiceFilter.billingPeriod = periodPrefix;
      paymentFilter.paymentDate = { $gte: dateStart, $lt: dateEnd };
      attendanceFilter.attendanceDate = { $regex: `^${periodPrefix}` };
      lessonFilter.lessonDate = { $regex: `^${periodPrefix}` };
      expenseFilter.expenseDate = { $gte: dateStart, $lt: dateEnd };
      donationFilter.donationDate = { $gte: dateStart, $lt: dateEnd };
      announcementFilter.createdAt = { $gte: dateStart, $lt: dateEnd };
    }

    const [
      totalStudents,
      activeStudents,
      invoices,
      payments,
      attendanceCount,
      lessonsCount,
      expenses,
      donations,
      announcementsCount,
    ] = await Promise.all([
      Student.countDocuments(scope),
      Student.countDocuments({ ...scope, status: 'active' }),
      FeeInvoice.find(invoiceFilter).select('totalAmount balanceAmount'),
      Payment.find(paymentFilter).select('amount'),
      Attendance.countDocuments(attendanceFilter),
      AcademicProgress.countDocuments(lessonFilter),
      Expense.find(expenseFilter).select('amount'),
      Donation.find(donationFilter).select('amount restrictedPurpose'),
      Announcement.countDocuments(announcementFilter),
    ]);

    const totalInvoiced = invoices.reduce((s, i) => s + i.totalAmount, 0);
    const totalPendingFees = invoices.reduce((s, i) => s + i.balanceAmount, 0);
    const totalFeeCollections = payments.reduce((s, p) => s + p.amount, 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const totalDonations = donations.reduce((s, d) => s + d.amount, 0);
    const restrictedDonations = donations
      .filter((d) => d.restrictedPurpose)
      .reduce((s, d) => s + d.amount, 0);

    res.status(200).json({
      success: true,
      data: {
        currency: 'PKR',
        students: { total: totalStudents, active: activeStudents },
        fees: { totalInvoiced, totalCollected: totalFeeCollections, totalPending: totalPendingFees },
        attendance: { totalRecords: attendanceCount },
        academic: { totalLessons: lessonsCount },
        finance: {
          totalDonations,
          restrictedDonations,
          totalExpenses,
          netCashMovement: totalFeeCollections + totalDonations - totalExpenses,
        },
        announcements: { total: announcementsCount },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const exportReportCsv = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const scope = getScope(req);
    const type = req.params.type;
    let headers: string[] = [];
    let rows: unknown[][] = [];

    if (type === 'students') {
      const data = await Student.find(scope).sort({ createdAt: -1 }).limit(1000);
      headers = ['Admission #', 'Full Name', 'Father Name', 'Program', 'Class/Section', 'Status'];
      rows = data.map((s) => [s.admissionNumber, s.fullName, s.fatherName, s.academicProgram, s.classSection ?? '', s.status]);
    } else if (type === 'payments') {
      const data = await Payment.find(scope).sort({ paymentDate: -1 }).limit(1000);
      headers = ['Receipt #', 'Invoice #', 'Student', 'Amount (PKR)', 'Method', 'Date', 'Status'];
      rows = data.map((p) => [p.receiptNumber, p.invoiceNumber, p.studentName, p.amount, p.paymentMethod, p.paymentDate.toISOString().slice(0, 10), p.status]);
    } else if (type === 'expenses') {
      const data = await Expense.find(scope).sort({ expenseDate: -1 }).limit(1000);
      headers = ['Ref #', 'Title', 'Category', 'Amount (PKR)', 'Method', 'Date', 'Status'];
      rows = data.map((e) => [e.referenceNumber, e.title, e.category, e.amount, e.paymentMethod, e.expenseDate.toISOString().slice(0, 10), e.status]);
    } else if (type === 'donations') {
      const data = await Donation.find(scope).sort({ donationDate: -1 }).limit(1000);
      headers = ['Ref #', 'Category', 'Donor', 'Restricted', 'Amount (PKR)', 'Method', 'Date'];
      rows = data.map((d) => [d.referenceNumber, d.category, d.isAnonymous ? 'Anonymous' : d.donorName ?? '', d.restrictedPurpose ? 'Yes' : 'No', d.amount, d.paymentMethod, d.donationDate.toISOString().slice(0, 10)]);
    } else {
      res.status(400).json({ success: false, message: 'Unsupported export type.' });
      return;
    }

    const csv = [
      headers.map(safeCsvCell).join(','),
      ...rows.map((r) => r.map(safeCsvCell).join(',')),
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${type}-report.csv"`);
    res.status(200).send(csv);
  } catch (error) {
    next(error);
  }
};
