import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { AcademicProgram } from '../models/AcademicProgram';
import { MadrasaClass } from '../models/Class';
import { Section } from '../models/Section';
import { Student } from '../models/Student';
import { StudentEnrollment } from '../models/StudentEnrollment';
import { recordAuditLog } from '../utils/audit.utils';

const getScope = (req: Request): Record<string, unknown> => {
  const scope: Record<string, unknown> = {};
  if (req.user?.madrasaId) {
    scope.madrasaId = req.user.madrasaId;
  } else if (req.user?._id) {
    scope.createdBy = req.user._id;
  }
  return scope;
};

export const listClasses = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const classes = await MadrasaClass.find(getScope(req)).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { classes } });
  } catch (error) {
    next(error);
  }
};

export const createClass = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const { name, code, description, academicYear, capacity } = req.body;
    if (!name || !code) throw new AppError('Class name and code are required.', 400);

    const created = await MadrasaClass.create({
      madrasaId: req.user.madrasaId,
      name: String(name).trim(),
      code: String(code).trim().toUpperCase(),
      description: description?.trim() || undefined,
      academicYear: academicYear?.trim() || String(new Date().getFullYear()),
      capacity: capacity ? Number(capacity) : undefined,
      assignedTeacherIds: [req.user._id],
      status: 'active',
      createdBy: req.user._id,
    });

    await recordAuditLog({
      req,
      action: 'CLASS_CREATED',
      description: `Created class ${created.name} (${created.code})`,
      entityType: 'class',
      entityId: created._id.toString(),
      madrasaId: created.madrasaId?.toString(),
    });

    res.status(201).json({ success: true, message: 'Class created successfully.', data: { class: created } });
  } catch (error) {
    next(error);
  }
};

export const updateClassStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { status } = req.body;
    const found = await MadrasaClass.findOne({ _id: req.params.id, ...getScope(req) });
    if (!found) throw new AppError('Class not found.', 404);
    found.status = status;
    found.updatedBy = req.user?._id;
    await found.save();
    res.status(200).json({ success: true, message: `Class marked ${status}.`, data: { class: found } });
  } catch (error) {
    next(error);
  }
};

export const listSections = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const filter: Record<string, unknown> = { ...getScope(req) };
    if (typeof req.query.classId === 'string') filter.classId = req.query.classId;
    const sections = await Section.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { sections } });
  } catch (error) {
    next(error);
  }
};

export const createSection = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const { classId, name, code, capacity } = req.body;
    if (!classId || !name || !code) throw new AppError('classId, section name, and code are required.', 400);

    const parent = await MadrasaClass.findOne({ _id: classId, ...getScope(req) });
    if (!parent) throw new AppError('Parent class not found in your scope.', 404);

    const section = await Section.create({
      madrasaId: req.user.madrasaId,
      classId: parent._id,
      name: String(name).trim(),
      code: String(code).trim().toUpperCase(),
      capacity: capacity ? Number(capacity) : undefined,
      assignedTeacherIds: [req.user._id],
      status: 'active',
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, message: 'Section created.', data: { section } });
  } catch (error) {
    next(error);
  }
};

export const listPrograms = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const programs = await AcademicProgram.find(getScope(req)).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { programs } });
  } catch (error) {
    next(error);
  }
};

export const createProgram = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const { name, code, description, duration, category } = req.body;
    if (!name || !code) throw new AppError('Program name and code are required.', 400);

    const program = await AcademicProgram.create({
      madrasaId: req.user.madrasaId,
      name: String(name).trim(),
      code: String(code).trim().toUpperCase(),
      description: description?.trim() || undefined,
      duration: duration?.trim() || undefined,
      category: category?.trim() || 'quranic',
      status: 'active',
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, message: 'Academic program created.', data: { program } });
  } catch (error) {
    next(error);
  }
};

export const assignStudentClass = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const { classId, sectionId, academicProgramId, remarks } = req.body;
    const student = await Student.findOne({ _id: req.params.id, ...getScope(req) });
    if (!student) throw new AppError('Student not found in your scope.', 404);

    const targetClass = await MadrasaClass.findOne({ _id: classId, ...getScope(req), status: 'active' });
    if (!targetClass) throw new AppError('Active target class not found.', 404);

    await StudentEnrollment.updateMany(
      { studentId: student._id, status: 'active' },
      { $set: { status: 'transferred', endDate: new Date() } },
    );

    const enrollment = await StudentEnrollment.create({
      madrasaId: req.user.madrasaId,
      studentId: student._id,
      classId: targetClass._id,
      sectionId: sectionId || undefined,
      academicProgramId: academicProgramId || undefined,
      effectiveDate: new Date(),
      assignedBy: req.user._id,
      remarks: remarks?.trim() || undefined,
      status: 'active',
    });

    student.classSection = targetClass.name;
    student.updatedBy = req.user._id;
    await student.save();

    await recordAuditLog({
      req,
      action: 'STUDENT_ASSIGNED_CLASS',
      description: `Assigned ${student.fullName} to class ${targetClass.name}`,
      entityType: 'student_enrollment',
      entityId: enrollment._id.toString(),
      madrasaId: student.madrasaId?.toString(),
    });

    res.status(201).json({ success: true, message: 'Student assigned to class.', data: { enrollment } });
  } catch (error) {
    next(error);
  }
};

export const getEnrollmentHistory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const history = await StudentEnrollment.find({ studentId: req.params.id })
      .sort({ createdAt: -1 })
      .populate('classId', 'name code')
      .populate('sectionId', 'name code')
      .populate('academicProgramId', 'name code');

    res.status(200).json({ success: true, data: { history } });
  } catch (error) {
    next(error);
  }
};
