import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { RefreshSession } from '../models/RefreshSession';
import { User } from '../models/User';
import { generateOpaqueToken, hashPassword, hashToken } from '../utils/auth.utils';
import { recordAuditLog } from '../utils/audit.utils';

const generateTeacherId = (): string => {
  const year = new Date().getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `TCH-${year}-${suffix}`;
};

export const createTeacher = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, username, email, phone, password, madrasaId, address, qualification, specialization, joiningDate } = req.body;
    const passwordHash = await hashPassword(password);

    const existing = await User.findOne({
      $or: [{ username: username.toLowerCase() }, ...(email ? [{ email: email.toLowerCase() }] : [])],
    });
    if (existing) {
      throw new AppError('A user with this username or email already exists.', 409);
    }

    const teacher = await User.create({
      name,
      username: username.toLowerCase(),
      email: email?.toLowerCase(),
      phone,
      password: passwordHash,
      role: 'teacher',
      teacherId: generateTeacherId(),
      address,
      qualification,
      specialization,
      joiningDate: joiningDate ? new Date(joiningDate) : new Date(),
      madrasaId: madrasaId || undefined,
      status: 'active',
      mustChangePassword: true,
      createdBy: req.user?._id,
    });

    await recordAuditLog({
      req,
      action: 'TEACHER_CREATED',
      description: `Created teacher account for ${teacher.name} (@${teacher.username})`,
      entityType: 'teacher',
      entityId: teacher._id.toString(),
      madrasaId: teacher.madrasaId?.toString(),
    });

    res.status(201).json({
      success: true,
      message: 'Teacher account created successfully.',
      data: { teacher: teacher.toSafeObject() },
    });
  } catch (error) {
    next(error);
  }
};

export const listTeachers = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const teachers = await User.find({ role: 'teacher' }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      data: { teachers: teachers.map((t) => t.toSafeObject()) },
    });
  } catch (error) {
    next(error);
  }
};

export const getTeacherById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const teacher = await User.findOne({ _id: req.params.id, role: 'teacher' });
    if (!teacher) {
      throw new AppError('Teacher account not found.', 404);
    }
    res.status(200).json({
      success: true,
      data: { teacher: teacher.toSafeObject() },
    });
  } catch (error) {
    next(error);
  }
};

export const updateTeacher = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, email, phone, address, qualification, specialization, joiningDate } = req.body;
    const teacher = await User.findOne({ _id: req.params.id, role: 'teacher' });
    if (!teacher) {
      throw new AppError('Teacher account not found.', 404);
    }

    if (name !== undefined) teacher.name = name;
    if (email !== undefined) teacher.email = email ? email.toLowerCase() : undefined;
    if (phone !== undefined) teacher.phone = phone || undefined;
    if (address !== undefined) teacher.address = address;
    if (qualification !== undefined) teacher.qualification = qualification;
    if (specialization !== undefined) teacher.specialization = specialization;
    if (joiningDate !== undefined) teacher.joiningDate = new Date(joiningDate);
    await teacher.save();

    await recordAuditLog({
      req,
      action: 'TEACHER_UPDATED',
      description: `Updated teacher account for ${teacher.name} (@${teacher.username})`,
      entityType: 'teacher',
      entityId: teacher._id.toString(),
      madrasaId: teacher.madrasaId?.toString(),
    });

    res.status(200).json({
      success: true,
      message: 'Teacher account updated.',
      data: { teacher: teacher.toSafeObject() },
    });
  } catch (error) {
    next(error);
  }
};

export const updateTeacherStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { status } = req.body;
    const teacher = await User.findOne({ _id: req.params.id, role: 'teacher' });
    if (!teacher) {
      throw new AppError('Teacher account not found.', 404);
    }

    teacher.status = status;
    await teacher.save();

    if (status !== 'active') {
      await RefreshSession.updateMany(
        { userId: teacher._id, revokedAt: { $exists: false } },
        { $set: { revokedAt: new Date() } },
      );
    }

    await recordAuditLog({
      req,
      action: status === 'active' ? 'TEACHER_ACTIVATED' : 'TEACHER_DEACTIVATED',
      description: `Set teacher ${teacher.name} (@${teacher.username}) status to ${status}`,
      entityType: 'teacher',
      entityId: teacher._id.toString(),
      madrasaId: teacher.madrasaId?.toString(),
    });

    res.status(200).json({
      success: true,
      message: `Teacher account status updated to ${status}.`,
      data: { teacher: teacher.toSafeObject() },
    });
  } catch (error) {
    next(error);
  }
};

export const initiateTeacherPasswordReset = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const teacher = await User.findOne({ _id: req.params.id, role: 'teacher' });
    if (!teacher) {
      throw new AppError('Teacher account not found.', 404);
    }

    const rawToken = generateOpaqueToken(32);
    teacher.passwordResetTokenHash = hashToken(rawToken);
    teacher.passwordResetExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await teacher.save();

    await RefreshSession.updateMany(
      { userId: teacher._id, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } },
    );

    await recordAuditLog({
      req,
      action: 'TEACHER_PASSWORD_RESET_INITIATED',
      description: `Initiated password reset for teacher ${teacher.name} (@${teacher.username})`,
      entityType: 'teacher',
      entityId: teacher._id.toString(),
      madrasaId: teacher.madrasaId?.toString(),
    });

    res.status(200).json({
      success: true,
      message: 'Password reset token generated and active sessions revoked.',
      data: {
        resetToken: rawToken,
        expiresAt: teacher.passwordResetExpiresAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const revokeTeacherSessions = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const teacher = await User.findOne({ _id: req.params.id, role: 'teacher' });
    if (!teacher) {
      throw new AppError('Teacher account not found.', 404);
    }

    const result = await RefreshSession.updateMany(
      { userId: teacher._id, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } },
    );

    await recordAuditLog({
      req,
      action: 'TEACHER_SESSIONS_REVOKED',
      description: `Revoked ${result.modifiedCount} active session(s) for ${teacher.name} (@${teacher.username})`,
      entityType: 'teacher',
      entityId: teacher._id.toString(),
      madrasaId: teacher.madrasaId?.toString(),
    });

    res.status(200).json({
      success: true,
      message: 'Active teacher sessions revoked successfully.',
      data: { revokedCount: result.modifiedCount },
    });
  } catch (error) {
    next(error);
  }
};

export const sendTeacherInvite = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const teacher = await User.findOne({ _id: req.params.id, role: 'teacher' });
    if (!teacher) {
      throw new AppError('Teacher account not found.', 404);
    }

    const rawToken = generateOpaqueToken(32);
    teacher.invitationTokenHash = hashToken(rawToken);
    teacher.invitationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await teacher.save();

    await recordAuditLog({
      req,
      action: 'TEACHER_INVITED',
      description: `Generated onboarding invitation token for ${teacher.name} (@${teacher.username})`,
      entityType: 'teacher',
      entityId: teacher._id.toString(),
      madrasaId: teacher.madrasaId?.toString(),
    });

    res.status(200).json({
      success: true,
      message: 'Invitation token generated (24h expiry). Deliver via email/SMS provider.',
      data: {
        expiresAt: teacher.invitationExpiresAt,
        ...(process.env.NODE_ENV !== 'production' && { invitationToken: rawToken }),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteTeacher = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const teacher = await User.findOne({ _id: req.params.id, role: 'teacher' });
    if (!teacher) {
      throw new AppError('Teacher account not found.', 404);
    }

    await RefreshSession.deleteMany({ userId: teacher._id });
    await User.deleteOne({ _id: teacher._id });

    await recordAuditLog({
      req,
      action: 'TEACHER_DELETED',
      description: `Deleted teacher account ${teacher.name} (@${teacher.username})`,
      entityType: 'teacher',
      entityId: teacher._id.toString(),
      madrasaId: teacher.madrasaId?.toString(),
    });

    res.status(200).json({
      success: true,
      message: `Teacher ${teacher.name} deleted.`,
    });
  } catch (error) {
    next(error);
  }
};
