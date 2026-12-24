import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { Attendance, AttendanceStatus } from '../models/Attendance';
import { Student } from '../models/Student';
import { recordAuditLog } from '../utils/audit.utils';

const VALID_STATUSES: AttendanceStatus[] = ['present', 'absent', 'late', 'leave'];

const getScope = (req: Request): Record<string, unknown> => {
  const scope: Record<string, unknown> = {};
  if (req.user?.madrasaId) scope.madrasaId = req.user.madrasaId;
  else if (req.user?._id) scope.markedBy = req.user._id;
  return scope;
};

const getTodayDate = (): string => new Date().toISOString().slice(0, 10);

export const getDailyAttendance = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const date = typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
      ? req.query.date
      : getTodayDate();

    const records = await Attendance.find({ ...getScope(req), attendanceDate: date }).sort({ studentName: 1 });
    const summary = {
      date,
      total: records.length,
      present: records.filter((r) => r.status === 'present').length,
      absent: records.filter((r) => r.status === 'absent').length,
      late: records.filter((r) => r.status === 'late').length,
      leave: records.filter((r) => r.status === 'leave').length,
    };

    res.status(200).json({ success: true, data: { records, summary } });
  } catch (error) {
    next(error);
  }
};

export const submitBulkAttendance = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const { attendanceDate, entries } = req.body as {
      attendanceDate?: string;
      entries?: Array<{ studentId: string; status: AttendanceStatus; remarks?: string }>;
    };

    const date = attendanceDate && /^\d{4}-\d{2}-\d{2}$/.test(attendanceDate)
      ? attendanceDate
      : getTodayDate();

    if (!Array.isArray(entries) || entries.length === 0) {
      throw new AppError('Attendance entries are required.', 400);
    }

    let savedCount = 0;
    let updatedCount = 0;

    for (const entry of entries) {
      if (!VALID_STATUSES.includes(entry.status)) continue;
      const student = await Student.findById(entry.studentId);
      if (!student) continue;

      const existing = await Attendance.findOne({ studentId: student._id, attendanceDate: date });
      if (existing) {
        if (existing.status !== entry.status) {
          existing.correctionHistory.push({
            previousStatus: existing.status,
            newStatus: entry.status,
            reason: entry.remarks?.trim() || 'Updated via daily attendance',
            correctedBy: req.user._id,
            correctedAt: new Date(),
          });
          existing.status = entry.status;
          existing.updatedBy = req.user._id;
          if (entry.remarks !== undefined) existing.remarks = entry.remarks.trim();
          await existing.save();
          updatedCount += 1;
        }
      } else {
        await Attendance.create({
          madrasaId: req.user.madrasaId,
          studentId: student._id,
          studentName: student.fullName,
          admissionNumber: student.admissionNumber,
          attendanceDate: date,
          status: entry.status,
          remarks: entry.remarks?.trim() || undefined,
          markedBy: req.user._id,
        });
        savedCount += 1;
      }
    }

    await recordAuditLog({
      req,
      action: 'ATTENDANCE_SUBMITTED',
      description: `Marked attendance for ${date}: ${savedCount} new, ${updatedCount} updated`,
      entityType: 'attendance',
    });

    res.status(200).json({
      success: true,
      message: `Attendance saved (${savedCount} new, ${updatedCount} updated).`,
      data: { date, savedCount, updatedCount },
    });
  } catch (error) {
    next(error);
  }
};

export const correctAttendance = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const { status, reason } = req.body as { status: AttendanceStatus; reason?: string };

    if (!VALID_STATUSES.includes(status)) {
      throw new AppError('Invalid attendance status.', 400);
    }
    if (!reason || !reason.trim()) {
      throw new AppError('A correction reason is required.', 400);
    }

    const record = await Attendance.findOne({ _id: req.params.id, ...getScope(req) });
    if (!record) throw new AppError('Attendance record not found.', 404);

    record.correctionHistory.push({
      previousStatus: record.status,
      newStatus: status,
      reason: reason.trim(),
      correctedBy: req.user._id,
      correctedAt: new Date(),
    });
    record.status = status;
    record.updatedBy = req.user._id;
    await record.save();

    res.status(200).json({
      success: true,
      message: 'Attendance corrected with history preserved.',
      data: { record },
    });
  } catch (error) {
    next(error);
  }
};
