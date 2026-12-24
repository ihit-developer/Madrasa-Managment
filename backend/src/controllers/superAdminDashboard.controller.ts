import { NextFunction, Request, Response } from 'express';
import { AuditLog } from '../models/AuditLog';
import { FeeInvoice } from '../models/FeeInvoice';
import { Payment } from '../models/Payment';
import { Student } from '../models/Student';
import { User } from '../models/User';

const parsePagination = (query: Request['query']) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

export const getDashboardOverview = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const validStudents = await Student.find({}).select('_id status');
    const validStudentIds = validStudents.map((s) => s._id);
    const activeStudents = validStudents.filter((s) => s.status === 'active').length;
    const totalStudents = validStudents.length;

    const [teacherStats, invoices, payments, recentActivities] = await Promise.all([
      User.aggregate<{ _id: string; count: number }>([
        { $match: { role: 'teacher' } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      FeeInvoice.find({
        studentId: { $in: validStudentIds },
        status: { $ne: 'cancelled' },
      }).select('totalAmount balanceAmount'),
      Payment.find({
        studentId: { $in: validStudentIds },
        status: 'completed',
      }).select('amount'),
      AuditLog.countDocuments(),
    ]);

    const tMap = new Map(teacherStats.map((s) => [s._id, s.count]));
    const activeTeachers = tMap.get('active') ?? 0;
    const inactiveTeachers =
      (tMap.get('inactive') ?? 0) + (tMap.get('suspended') ?? 0) + (tMap.get('pending') ?? 0);
    const totalTeachers = activeTeachers + inactiveTeachers;

    const totalInvoiced = invoices.reduce((sum, i) => sum + i.totalAmount, 0);
    const monthlyFeeCollection = payments.reduce((sum, p) => sum + p.amount, 0);
    const pendingFeeAmount = invoices.reduce((sum, i) => sum + i.balanceAmount, 0);

    res.status(200).json({
      success: true,
      data: {
        totalMadrasas: 1,
        totalTeachers,
        activeTeachers,
        inactiveTeachers,
        totalStudents,
        activeStudents,
        totalInvoiced,
        monthlyFeeCollection,
        pendingFeeAmount,
        todayAttendancePercent: 0,
        totalExpenses: 0,
        totalAuditLogs: recentActivities,
        moduleAvailability: {
          teachers: true,
          students: true,
          fees: true,
          attendance: true,
          academic: false,
          finance: false,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getFinancialSummary = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  res.status(200).json({
    success: true,
    data: {
      available: false,
      message: 'Financial modules (Fees, Donations, Expenses) have not been implemented yet.',
      totalExpectedFees: 0,
      totalCollectedFees: 0,
      pendingFees: 0,
      partialPayments: 0,
      totalDonations: 0,
      totalExpenses: 0,
      netBalance: 0,
      monthlyCollections: [],
      monthlyExpenses: [],
    },
  });
};

export const getStudentSummary = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const [statusCounts, recentStudents] = await Promise.all([
      User.aggregate<{ _id: string; count: number }>([
        { $match: { role: 'student' } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      User.find({ role: 'student' }).sort({ createdAt: -1 }).limit(5),
    ]);

    const sMap = new Map(statusCounts.map((s) => [s._id, s.count]));
    const activeStudents = sMap.get('active') ?? 0;
    const totalStudents = Array.from(sMap.values()).reduce((sum, n) => sum + n, 0);

    res.status(200).json({
      success: true,
      data: {
        totalStudents,
        activeStudents,
        inactiveStudents: totalStudents - activeStudents,
        categories: {
          nazra: 0,
          hifz: 0,
          qaida: 0,
        },
        recentStudents: recentStudents.map((s) => s.toSafeObject()),
        categoriesAvailable: false,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAttendanceSummary = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  res.status(200).json({
    success: true,
    data: {
      available: false,
      message: 'Attendance Management module has not been implemented yet.',
      todayTotal: 0,
      present: 0,
      absent: 0,
      late: 0,
      leave: 0,
      monthlyPercentage: 0,
      dailyTrend: [],
    },
  });
};

export const getAcademicSummary = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  res.status(200).json({
    success: true,
    data: {
      available: false,
      message: 'Academic modules (Hifz, Nazra, Qaida) have not been implemented yet.',
      hifzStudents: 0,
      nazraStudents: 0,
      qaidaStudents: 0,
      recentlyCompletedParas: 0,
      recentActivities: [],
    },
  });
};

export const listActivities = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter: Record<string, unknown> = {};
    if (typeof req.query.action === 'string' && req.query.action.trim()) {
      filter.action = req.query.action.trim();
    }

    const [items, total] = await Promise.all([
      AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      AuditLog.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: {
        activities: items,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const listTeacherActivities = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = { actorId: req.params.id };

    const [items, total] = await Promise.all([
      AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      AuditLog.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: {
        activities: items,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const listStudentsReadOnly = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter: Record<string, unknown> = {};
    if (typeof req.query.status === 'string' && req.query.status !== 'all') {
      filter.status = req.query.status;
    }
    if (typeof req.query.search === 'string' && req.query.search.trim()) {
      const regex = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [
        { fullName: regex },
        { fatherName: regex },
        { admissionNumber: regex },
        { 'guardianDetails.phone': regex },
      ];
    }

    const [students, total] = await Promise.all([
      Student.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Student.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: {
        students: students.map((s) => ({
          id: s._id.toString(),
          name: s.fullName,
          fullName: s.fullName,
          fatherName: s.fatherName,
          admissionNumber: s.admissionNumber,
          academicProgram: s.academicProgram,
          classSection: s.classSection,
          guardianPhone: s.guardianDetails?.phone,
          username: s.admissionNumber,
          status: s.status,
          hasLogin: Boolean(s.userId),
          createdAt: s.createdAt,
        })),
        pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getStudentReadOnlyById = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: 'student' });
    if (!student) {
      res.status(404).json({ success: false, message: 'Student account not found.' });
      return;
    }
    res.status(200).json({
      success: true,
      data: { student: student.toSafeObject() },
    });
  } catch (error) {
    next(error);
  }
};

export const getFeesOverview = async (_req: Request, res: Response): Promise<void> => {
  res.status(200).json({
    success: true,
    data: {
      available: false,
      message: 'Fee modules have not been implemented yet.',
      items: [],
    },
  });
};

export const getReportsCatalog = async (_req: Request, res: Response): Promise<void> => {
  res.status(200).json({
    success: true,
    data: {
      reports: [
        { id: 'overall', title: 'Overall Madrasa Report', available: true },
        { id: 'teachers', title: 'Teacher Performance Report', available: true },
        { id: 'students', title: 'Student Report', available: true },
        { id: 'fee-collection', title: 'Monthly Fee Collection Report', available: false },
        { id: 'pending-fees', title: 'Pending Fee Report', available: false },
        { id: 'attendance', title: 'Attendance Report', available: false },
        { id: 'academic', title: 'Academic Progress Report', available: false },
        { id: 'finance', title: 'Income and Expense Report', available: false },
        { id: 'activity', title: 'Teacher Activity Report', available: true },
      ],
    },
  });
};
