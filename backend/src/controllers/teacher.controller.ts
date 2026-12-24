import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { RefreshSession } from '../models/RefreshSession';
import { User } from '../models/User';
import { hashPassword } from '../utils/auth.utils';

export const createStudentAccount = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { studentId } = req.params;
    const { name, username, email, phone, password } = req.body;

    const existing = await User.findOne({
      $or: [
        { username: username.toLowerCase() },
        ...(email ? [{ email: email.toLowerCase() }] : []),
        { studentId },
      ],
    });
    if (existing) {
      throw new AppError('A login account already exists for this student, username, or email.', 409);
    }

    const passwordHash = await hashPassword(password);
    const studentUser = await User.create({
      name,
      username: username.toLowerCase(),
      email: email?.toLowerCase(),
      phone,
      password: passwordHash,
      role: 'student',
      madrasaId: req.user?.madrasaId,
      studentId,
      status: 'active',
      mustChangePassword: true,
      createdBy: req.user?._id,
    });

    res.status(201).json({
      success: true,
      message: 'Student login account created successfully.',
      data: { account: studentUser.toSafeObject() },
    });
  } catch (error) {
    next(error);
  }
};

export const listStudentAccounts = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const filter: Record<string, unknown> = { role: 'student' };
    if (req.user?.madrasaId) {
      filter.madrasaId = req.user.madrasaId;
    }

    const accounts = await User.find(filter).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      data: { accounts: accounts.map((a) => a.toSafeObject()) },
    });
  } catch (error) {
    next(error);
  }
};

export const updateStudentAccountStatus = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { status } = req.body;
    const filter: Record<string, unknown> = { _id: req.params.id, role: 'student' };
    if (req.user?.madrasaId) {
      filter.madrasaId = req.user.madrasaId;
    }

    const account = await User.findOne(filter);
    if (!account) {
      throw new AppError('Student account not found in your madrasa scope.', 404);
    }

    account.status = status;
    await account.save();

    if (status !== 'active') {
      await RefreshSession.updateMany(
        { userId: account._id, revokedAt: { $exists: false } },
        { $set: { revokedAt: new Date() } },
      );
    }

    res.status(200).json({
      success: true,
      message: `Student account status updated to ${status}.`,
      data: { account: account.toSafeObject() },
    });
  } catch (error) {
    next(error);
  }
};
