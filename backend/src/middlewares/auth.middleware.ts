import { NextFunction, Request, Response } from 'express';
import { User, IUser } from '../models/User';
import { UserRole } from '../types/auth.types';
import { verifyAccessToken } from '../utils/auth.utils';
import { AppError } from './errorHandler';

declare global {
  namespace Express {
    interface Request {
      user?: IUser;
    }
  }
}

export const authenticateUser = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required. Please log in.', 401);
    }

    const token = authHeader.slice(7).trim();
    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub);

    if (!user) {
      throw new AppError('User account no longer exists.', 401);
    }

    req.user = user;
    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }
    next(new AppError('Invalid or expired access token.', 401));
  }
};

export const verifyActiveAccount = (req: Request, _res: Response, next: NextFunction): void => {
  if (!req.user) {
    next(new AppError('Authentication required.', 401));
    return;
  }

  if (req.user.status !== 'active') {
    next(new AppError(`Account is ${req.user.status}. Please contact your administrator.`, 403));
    return;
  }

  next();
};

export const authorizeRoles = (...allowedRoles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new AppError('You do not have permission to perform this action.', 403));
      return;
    }

    next();
  };
};

export const verifyMadrasaAccess = (req: Request, _res: Response, next: NextFunction): void => {
  if (!req.user) {
    next(new AppError('Authentication required.', 401));
    return;
  }

  if (req.user.role === 'super_admin') {
    next();
    return;
  }

  const targetMadrasaId = req.params.madrasaId || req.body?.madrasaId;
  if (targetMadrasaId && req.user.madrasaId?.toString() !== String(targetMadrasaId)) {
    next(new AppError('Access denied for this madrasa.', 403));
    return;
  }

  next();
};
