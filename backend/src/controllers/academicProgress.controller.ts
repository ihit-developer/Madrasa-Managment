import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { AcademicProgress, QuranProgram } from '../models/AcademicProgress';
import { Student } from '../models/Student';
import { recordAuditLog } from '../utils/audit.utils';

const getScope = (req: Request): Record<string, unknown> => {
  const scope: Record<string, unknown> = {};
  if (req.user?.madrasaId) scope.madrasaId = req.user.madrasaId;
  else if (req.user?._id) scope.teacherId = req.user._id;
  return scope;
};

export const listAcademicProgress = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const filter: Record<string, unknown> = { ...getScope(req) };
    if (typeof req.query.program === 'string' && req.query.program !== 'all') {
      filter.academicProgram = req.query.program;
    }
    if (typeof req.query.studentId === 'string' && req.query.studentId.trim()) {
      filter.studentId = req.query.studentId.trim();
    }

    const lessons = await AcademicProgress.find(filter).sort({ lessonDate: -1, createdAt: -1 }).limit(100);
    res.status(200).json({ success: true, data: { lessons } });
  } catch (error) {
    next(error);
  }
};

export const createAcademicProgress = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const {
      studentId,
      academicProgram,
      lessonDate,
      surahOrBook,
      paraNumber,
      lessonDetail,
      revisionDetail,
      target,
      completedTarget,
      completionStatus = 'completed',
      mistakesCount = 0,
      assessment,
      remarks,
    } = req.body;

    if (!studentId || !['hifz', 'nazra', 'qaida'].includes(academicProgram)) {
      throw new AppError('A valid studentId and academicProgram (hifz, nazra, qaida) are required.', 400);
    }

    const student = await Student.findById(studentId);
    if (!student) throw new AppError('Student not found.', 404);

    const date = lessonDate && /^\d{4}-\d{2}-\d{2}$/.test(lessonDate)
      ? lessonDate
      : new Date().toISOString().slice(0, 10);

    const lesson = await AcademicProgress.create({
      madrasaId: req.user.madrasaId,
      studentId: student._id,
      studentName: student.fullName,
      admissionNumber: student.admissionNumber,
      teacherId: req.user._id,
      academicProgram: academicProgram as QuranProgram,
      lessonDate: date,
      surahOrBook: surahOrBook?.trim() || undefined,
      paraNumber: paraNumber ? Number(paraNumber) : undefined,
      lessonDetail: lessonDetail?.trim() || undefined,
      revisionDetail: revisionDetail?.trim() || undefined,
      target: target?.trim() || undefined,
      completedTarget: completedTarget?.trim() || undefined,
      completionStatus,
      mistakesCount: Math.max(0, Number(mistakesCount) || 0),
      assessment: assessment || undefined,
      remarks: remarks?.trim() || undefined,
      createdBy: req.user._id,
    });

    await recordAuditLog({
      req,
      action: 'ACADEMIC_LESSON_RECORDED',
      description: `Recorded ${academicProgram.toUpperCase()} lesson for ${student.fullName} (${date})`,
      entityType: 'academic_progress',
      entityId: lesson._id.toString(),
      madrasaId: student.madrasaId?.toString(),
    });

    res.status(201).json({
      success: true,
      message: `${academicProgram.toUpperCase()} lesson recorded.`,
      data: { lesson },
    });
  } catch (error) {
    next(error);
  }
};
