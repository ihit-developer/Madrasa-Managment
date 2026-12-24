import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { DayOfWeek, Timetable } from '../models/Timetable';
import { recordAuditLog } from '../utils/audit.utils';

const getScope = (req: Request): Record<string, unknown> => {
  const scope: Record<string, unknown> = {};
  if (req.user?.madrasaId) scope.madrasaId = req.user.madrasaId;
  else if (req.user?._id) scope.createdBy = req.user._id;
  return scope;
};

const toMinutes = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

const hasOverlap = (s1: string, e1: string, s2: string, e2: string): boolean => {
  return toMinutes(s1) < toMinutes(e2) && toMinutes(s2) < toMinutes(e1);
};

export const listTimetables = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const timetables = await Timetable.find(getScope(req)).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { timetables } });
  } catch (error) {
    next(error);
  }
};

export const createTimetable = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const { title, className, academicYear } = req.body;
    if (!title) throw new AppError('Timetable title is required.', 400);

    const timetable = await Timetable.create({
      madrasaId: req.user.madrasaId,
      title: String(title).trim(),
      className: className?.trim() || undefined,
      academicYear: academicYear?.trim() || String(new Date().getFullYear()),
      status: 'draft',
      entries: [],
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, message: 'Timetable draft created.', data: { timetable } });
  } catch (error) {
    next(error);
  }
};

export const addTimetableEntry = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const { dayOfWeek, startTime, endTime, subject, room, entryType = 'class' } = req.body as {
      dayOfWeek: DayOfWeek;
      startTime: string;
      endTime: string;
      subject: string;
      room?: string;
      entryType?: 'class' | 'break' | 'prayer' | 'revision';
    };

    if (!dayOfWeek || !startTime || !endTime || !subject) {
      throw new AppError('dayOfWeek, startTime, endTime, and subject are required.', 400);
    }
    if (toMinutes(endTime) <= toMinutes(startTime)) {
      throw new AppError('End time must be later than start time.', 400);
    }

    const timetable = await Timetable.findOne({ _id: req.params.id, ...getScope(req) });
    if (!timetable) throw new AppError('Timetable not found.', 404);

    // Conflict detection within the same timetable
    const conflict = timetable.entries.find(
      (e) => e.dayOfWeek === dayOfWeek && hasOverlap(startTime, endTime, e.startTime, e.endTime),
    );
    if (conflict) {
      throw new AppError(
        `Time conflict with "${conflict.subject}" (${conflict.startTime}–${conflict.endTime}).`,
        409,
      );
    }

    timetable.entries.push({
      dayOfWeek,
      startTime: startTime.trim(),
      endTime: endTime.trim(),
      subject: subject.trim(),
      teacherId: req.user._id,
      teacherName: req.user.name,
      room: room?.trim() || undefined,
      entryType,
    });
    await timetable.save();

    res.status(201).json({ success: true, message: 'Schedule entry added.', data: { timetable } });
  } catch (error) {
    next(error);
  }
};

export const publishTimetable = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const timetable = await Timetable.findOne({ _id: req.params.id, ...getScope(req) });
    if (!timetable) throw new AppError('Timetable not found.', 404);
    if (timetable.entries.length === 0) {
      throw new AppError('Add at least one schedule entry before publishing.', 400);
    }

    timetable.status = 'published';
    timetable.publishedBy = req.user._id;
    timetable.publishedAt = new Date();
    await timetable.save();

    await recordAuditLog({
      req,
      action: 'TIMETABLE_PUBLISHED',
      description: `Published timetable "${timetable.title}" (${timetable.entries.length} entries)`,
      entityType: 'timetable',
      entityId: timetable._id.toString(),
    });

    res.status(200).json({ success: true, message: 'Timetable published.', data: { timetable } });
  } catch (error) {
    next(error);
  }
};
