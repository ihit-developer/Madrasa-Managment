import { NextFunction, Request, Response } from 'express';
import { AuditLog } from '../models/AuditLog';
import { AppError } from '../middlewares/errorHandler';
import { User } from '../models/User';

const getTeacherScope = (req: Request): Record<string, unknown> => {
  const scope: Record<string, unknown> = { role: 'student' };
  if (req.user?.madrasaId) {
    scope.madrasaId = req.user.madrasaId;
  } else if (req.user?._id) {
    scope.createdBy = req.user._id;
  }
  return scope;
};

export const getTeacherOverview = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const studentFilter = getTeacherScope(req);
    const [statusCounts, recentActivitiesCount] = await Promise.all([
      User.aggregate<{ _id: string; count: number }>([
        { $match: studentFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      AuditLog.countDocuments({ actorId: req.user?._id }),
    ]);

    const sMap = new Map(statusCounts.map((s) => [s._id, s.count]));
    const activeStudents = sMap.get('active') ?? 0;
    const totalStudents = Array.from(sMap.values()).reduce((sum, n) => sum + n, 0);

    res.status(200).json({
      success: true,
      data: {
        totalStudents,
        activeStudents,
        todayPresent: 0,
        todayAbsent: 0,
        monthlyFeeCollection: 0,
        pendingFees: 0,
        hifzStudents: 0,
        nazraStudents: 0,
        qaidaStudents: 0,
        recentActivitiesCount,
        moduleAvailability: {
          students: true,
          fees: false,
          attendance: false,
          academic: false,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getTeacherStudentSummary = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const studentFilter = getTeacherScope(req);
    const [statusCounts, recentStudents] = await Promise.all([
      User.aggregate<{ _id: string; count: number }>([
        { $match: studentFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      User.find(studentFilter).sort({ createdAt: -1 }).limit(5),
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
        recentStudents: recentStudents.map((s) => s.toSafeObject()),
        categoriesAvailable: false,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getTeacherFeeSummary = async (_req: Request, res: Response): Promise<void> => {
  res.status(200).json({
    success: true,
    data: {
      available: false,
      message: 'Fee modules have not been implemented yet.',
      expectedFees: 0,
      collectedFees: 0,
      remainingFees: 0,
      partialPayments: 0,
      recentCollections: [],
    },
  });
};

export const getTeacherAttendanceSummary = async (_req: Request, res: Response): Promise<void> => {
  res.status(200).json({
    success: true,
    data: {
      available: false,
      message: 'Attendance Management module has not been implemented yet.',
      total: 0,
      present: 0,
      absent: 0,
      late: 0,
      leave: 0,
      percentage: 0,
    },
  });
};

export const getTeacherAcademicSummary = async (_req: Request, res: Response): Promise<void> => {
  res.status(200).json({
    success: true,
    data: {
      available: false,
      message: 'Academic modules (Hifz, Nazra, Qaida) have not been implemented yet.',
      hifzStudents: 0,
      nazraStudents: 0,
      qaidaStudents: 0,
    },
  });
};

export const getTeacherRecentActivities = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const activities = await AuditLog.find({ actorId: req.user?._id })
      .sort({ createdAt: -1 })
      .limit(20);

    res.status(200).json({
      success: true,
      data: { activities },
    });
  } catch (error) {
    next(error);
  }
};

export const getTeacherPendingTasks = async (_req: Request, res: Response): Promise<void> => {
  res.status(200).json({
    success: true,
    data: { tasks: [] },
  });
};

export const getTeacherProfile = async (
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
      data: { profile: req.user.toSafeObject() },
    });
  } catch (error) {
    next(error);
  }
};

export const updateTeacherProfile = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401);
    }
    const { name, email, phone } = req.body as {
      name?: string;
      email?: string;
      phone?: string;
    };

    if (typeof name === 'string' && name.trim().length >= 2) {
      req.user.name = name.trim();
    }
    if (typeof email === 'string' && email.trim()) {
      req.user.email = email.trim().toLowerCase();
    }
    if (typeof phone === 'string') {
      req.user.phone = phone.trim() || undefined;
    }

    await req.user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: { profile: req.user.toSafeObject() },
    });
  } catch (error) {
    next(error);
  }
};
