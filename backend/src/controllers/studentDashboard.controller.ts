import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { User } from '../models/User';
import { Announcement } from '../models/Announcement';
import { Student } from '../models/Student';
import { FeeInvoice } from '../models/FeeInvoice';
import { Payment } from '../models/Payment';
import { Attendance } from '../models/Attendance';
import { AcademicProgress } from '../models/AcademicProgress';
import { Timetable } from '../models/Timetable';
import { Notification } from '../models/Notification';

const getLinkedStudent = async (req: Request) => {
  if (!req.user) throw new AppError('Authentication required.', 401);
  const student = await Student.findOne({ userId: req.user._id });
  if (!student) throw new AppError('Student profile is not linked to this account.', 404);
  return student;
};

const getAcademicPercentage = (lessons: Array<{ completionStatus: string }>): number => {
  if (lessons.length === 0) return 0;
  const score = lessons.reduce((sum, lesson) =>
    sum + (lesson.completionStatus === 'completed' ? 100 : lesson.completionStatus === 'partial' ? 50 : 0), 0);
  return Math.round(score / lessons.length);
};

export const getStudentOverview = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401);
    }

    const student = await getLinkedStudent(req);
    const currentPeriod = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
    const [invoices, attendanceRecords, lessons, timetables, unreadNotifications] = await Promise.all([
      FeeInvoice.find({ studentId: student._id, status: { $ne: 'cancelled' } }).sort({ billingPeriod: -1 }).limit(100).lean(),
      Attendance.find({ studentId: student._id }).sort({ attendanceDate: -1 }).limit(365).lean(),
      AcademicProgress.find({ studentId: student._id }).sort({ lessonDate: -1 }).limit(100).lean(),
      Timetable.find({ ...(student.madrasaId ? { madrasaId: student.madrasaId } : { createdBy: student.createdBy }), status: 'published' }).lean(),
      Notification.countDocuments({ recipientUserId: req.user._id, readAt: { $exists: false } }),
    ]);
    const currentMonthFee = invoices.filter((invoice) => invoice.billingPeriod === currentPeriod)
      .reduce((sum, invoice) => sum + invoice.totalAmount, 0);
    const outstandingBalance = invoices.reduce((sum, invoice) => sum + invoice.balanceAmount, 0);
    const attended = attendanceRecords.filter((record) => record.status === 'present' || record.status === 'late').length;
    const attendancePercentage = attendanceRecords.length ? Math.round((attended / attendanceRecords.length) * 100) : 0;

    res.status(200).json({
      success: true,
      data: {
        profile: req.user.toSafeObject(),
        totalAttendance: attendanceRecords.length,
        attendancePercentage,
        currentMonthFee,
        outstandingBalance,
        academicProgress: getAcademicPercentage(lessons),
        moduleAvailability: {
          profile: true,
          fees: true,
          attendance: true,
          academic: true,
          timetable: timetables.length > 0,
          announcements: true,
          notifications: true,
        },
        unreadNotifications,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getStudentProfile = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401);
    }
    res.status(200).json({
      success: true,
      data: {
        profile: req.user.toSafeObject(),
        notice: 'Please contact your Teacher to update your information.',
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getStudentTeacher = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401);
    }

    let teacher = null;
    if (req.user.createdBy) {
      const found = await User.findOne({ _id: req.user.createdBy, role: 'teacher' });
      if (found) {
        teacher = {
          id: found._id.toString(),
          name: found.name,
          status: found.status,
        };
      }
    }

    res.status(200).json({
      success: true,
      data: { teacher },
    });
  } catch (error) {
    next(error);
  }
};

export const getStudentFees = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const student = await getLinkedStudent(req);
    const invoices = await FeeInvoice.find({ studentId: student._id, status: { $ne: 'cancelled' } })
      .sort({ billingPeriod: -1, issueDate: -1 }).limit(100).lean();
    const currentPeriod = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
    const currentMonthFee = invoices.filter((invoice) => invoice.billingPeriod === currentPeriod)
      .reduce((sum, invoice) => sum + invoice.totalAmount, 0);
    res.status(200).json({
      success: true,
      data: {
        available: true,
        currentMonthFee,
        totalInvoiced: invoices.reduce((sum, invoice) => sum + invoice.totalAmount, 0),
        totalPaid: invoices.reduce((sum, invoice) => sum + invoice.paidAmount, 0),
        outstandingBalance: invoices.reduce((sum, invoice) => sum + invoice.balanceAmount, 0),
        invoices,
      },
    });
  } catch (error) { next(error); }
};

export const getStudentPayments = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const student = await getLinkedStudent(req);
    const payments = await Payment.find({ studentId: student._id }).sort({ paymentDate: -1 }).limit(100).lean();
    res.status(200).json({
      success: true,
      data: { available: true, payments, totalPaid: payments.filter((payment) => payment.status === 'completed').reduce((sum, payment) => sum + payment.amount, 0) },
    });
  } catch (error) { next(error); }
};

export const getStudentAttendance = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const student = await getLinkedStudent(req);
    const records = await Attendance.find({ studentId: student._id }).sort({ attendanceDate: -1 }).limit(365).lean();
    const present = records.filter((record) => record.status === 'present').length;
    const absent = records.filter((record) => record.status === 'absent').length;
    const late = records.filter((record) => record.status === 'late').length;
    const leave = records.filter((record) => record.status === 'leave').length;
    const percentage = records.length ? Math.round(((present + late) / records.length) * 100) : 0;
    res.status(200).json({ success: true, data: { available: true, workingDays: records.length, present, absent, late, leave, percentage, records } });
  } catch (error) { next(error); }
};

export const getStudentAcademicProgress = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const student = await getLinkedStudent(req);
    const history = await AcademicProgress.find({ studentId: student._id }).sort({ lessonDate: -1 }).limit(100).lean();
    res.status(200).json({ success: true, data: { available: true, category: student.academicProgram, progressPercentage: getAcademicPercentage(history), lessonCount: history.length, history } });
  } catch (error) { next(error); }
};

export const getStudentTimetable = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const student = await getLinkedStudent(req);
    const schedules = await Timetable.find({ ...(student.madrasaId ? { madrasaId: student.madrasaId } : { createdBy: student.createdBy }), status: 'published' }).sort({ publishedAt: -1 }).lean();
    const className = student.classSection?.trim().toLowerCase();
    const program = student.academicProgram.toLowerCase();
    const timetables = schedules.filter((schedule) => {
      if (!schedule.className) return true;
      const timetableClass = schedule.className.toLowerCase();
      return className ? timetableClass.includes(className) : timetableClass.includes(program);
    });
    res.status(200).json({ success: true, data: { available: timetables.length > 0, timetables } });
  } catch (error) { next(error); }
};

export const getStudentAnnouncements = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const student = await getLinkedStudent(req);
    const scope = student.madrasaId ? { madrasaId: student.madrasaId } : { createdBy: student.createdBy };
    const announcements = await Announcement.find({
      ...scope,
      targetType: 'all_students',
      status: 'published',
    }).sort({ publishedAt: -1, createdAt: -1 }).limit(100).lean();
    res.status(200).json({ success: true, data: { available: true, announcements } });
  } catch (error) {
    next(error);
  }
};

export const getStudentNotifications = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const notifications = await Notification.find({ recipientUserId: req.user._id })
      .sort({ createdAt: -1 }).limit(100).lean();
    res.status(200).json({
      success: true,
      data: {
        available: true,
        unreadCount: notifications.filter((notification) => !notification.readAt).length,
        notifications,
      },
    });
  } catch (error) { next(error); }
};
