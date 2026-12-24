import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { RefreshSession } from '../models/RefreshSession';
import { User } from '../models/User';
import {
  comparePassword,
  generateOpaqueToken,
  getRefreshTokenExpiryDate,
  hashPassword,
  hashToken,
  signAccessToken,
} from '../utils/auth.utils';

const issueTokenPair = async (userId: string, role: string, madrasaId: string | undefined, req: Request, familyId?: string) => {
  const accessToken = signAccessToken({
    sub: userId,
    role: role as 'super_admin' | 'teacher' | 'student',
    madrasaId,
  });
  const refreshToken = generateOpaqueToken(48);
  const tokenHash = hashToken(refreshToken);

  await RefreshSession.create({
    userId,
    tokenHash,
    familyId: familyId ?? crypto.randomUUID(),
    expiresAt: getRefreshTokenExpiryDate(),
    userAgent: req.headers['user-agent']?.slice(0, 255),
    ipAddress: req.ip?.slice(0, 64),
  });

  return { accessToken, refreshToken, tokenHash };
};

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { identifier, password } = req.body as { identifier: string; password: string };
    const normalized = identifier.trim().toLowerCase();

    const user = await User.findOne({
      $or: [{ username: normalized }, { email: normalized }, { phone: identifier.trim() }],
    }).select('+password');

    if (!user) {
      throw new AppError('Invalid credentials.', 401);
    }

    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      throw new AppError('Invalid credentials.', 401);
    }

    if (user.status !== 'active') {
      throw new AppError(`Your account is ${user.status}. Please contact your administrator.`, 403);
    }

    user.lastLoginAt = new Date();
    await user.save();

    const { accessToken, refreshToken } = await issueTokenPair(
      user._id.toString(),
      user.role,
      user.madrasaId?.toString(),
      req,
    );

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: user.toSafeObject(),
        accessToken,
        refreshToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { refreshToken } = req.body as { refreshToken: string };
    const tokenHash = hashToken(refreshToken);

    const session = await RefreshSession.findOne({ tokenHash });
    if (!session) {
      throw new AppError('Invalid refresh token.', 401);
    }

    if (session.revokedAt) {
      // Reuse detection: revoke entire token family
      await RefreshSession.updateMany(
        { familyId: session.familyId, revokedAt: { $exists: false } },
        { $set: { revokedAt: new Date() } },
      );
      throw new AppError('Session has been revoked. Please log in again.', 401);
    }

    if (session.expiresAt.getTime() < Date.now()) {
      session.revokedAt = new Date();
      await session.save();
      throw new AppError('Refresh token expired. Please log in again.', 401);
    }

    const user = await User.findById(session.userId);
    if (!user || user.status !== 'active') {
      session.revokedAt = new Date();
      await session.save();
      throw new AppError('Account is inactive or no longer exists.', 403);
    }

    const nextTokens = await issueTokenPair(
      user._id.toString(),
      user.role,
      user.madrasaId?.toString(),
      req,
      session.familyId,
    );

    session.revokedAt = new Date();
    session.replacedByTokenHash = nextTokens.tokenHash;
    await session.save();

    res.status(200).json({
      success: true,
      data: {
        user: user.toSafeObject(),
        accessToken: nextTokens.accessToken,
        refreshToken: nextTokens.refreshToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { refreshToken } = req.body as { refreshToken?: string };
    if (refreshToken) {
      const tokenHash = hashToken(refreshToken);
      await RefreshSession.updateOne(
        { tokenHash, revokedAt: { $exists: false } },
        { $set: { revokedAt: new Date() } },
      );
    }

    res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const logoutAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401);
    }

    await RefreshSession.updateMany(
      { userId: req.user._id, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } },
    );

    res.status(200).json({
      success: true,
      message: 'All sessions have been revoked.',
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401);
    }

    res.status(200).json({
      success: true,
      data: {
        user: req.user.toSafeObject(),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401);
    }

    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      throw new AppError('User not found.', 404);
    }

    const isMatch = await comparePassword(currentPassword, user.password);
    if (!isMatch) {
      throw new AppError('Current password is incorrect.', 400);
    }

    user.password = await hashPassword(newPassword);
    user.mustChangePassword = false;
    await user.save();

    await RefreshSession.updateMany(
      { userId: user._id, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } },
    );

    res.status(200).json({
      success: true,
      message: 'Password changed successfully. Please log in again.',
    });
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email } = req.body as { email: string };
    const user = await User.findOne({ email: email.toLowerCase() });

    // Always return generic message to prevent user enumeration
    if (user && user.status === 'active') {
      const rawToken = generateOpaqueToken(32);
      user.passwordResetTokenHash = hashToken(rawToken);
      user.passwordResetExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
      await user.save();

      // In production, send rawToken via verified email/SMS provider. Never log tokens.
    }

    res.status(200).json({
      success: true,
      message: 'If an active account matches that email, password reset instructions have been sent.',
    });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { token, newPassword } = req.body as { token: string; newPassword: string };
    const tokenHash = hashToken(token);

    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { $gt: new Date() },
    }).select('+password +passwordResetTokenHash +passwordResetExpiresAt');

    if (!user) {
      throw new AppError('Invalid or expired password reset token.', 400);
    }

    user.password = await hashPassword(newPassword);
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpiresAt = undefined;
    user.mustChangePassword = false;
    await user.save();

    await RefreshSession.updateMany(
      { userId: user._id, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } },
    );

    res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. Please log in.',
    });
  } catch (error) {
    next(error);
  }
};
