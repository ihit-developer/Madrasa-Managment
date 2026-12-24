import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { AccessTokenPayload } from '../types/auth.types';

const BCRYPT_ROUNDS = 12;

const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET must be configured with at least 16 characters.');
  }
  return secret;
};

export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
};

export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};

export const hashToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

export const generateOpaqueToken = (bytes = 48): string => {
  return crypto.randomBytes(bytes).toString('hex');
};

export const signAccessToken = (payload: Omit<AccessTokenPayload, 'type'>): string => {
  const expiresIn = (process.env.JWT_ACCESS_EXPIRES_IN || '15m') as SignOptions['expiresIn'];
  return jwt.sign({ ...payload, type: 'access' }, getJwtSecret(), { expiresIn });
};

export const verifyAccessToken = (token: string): AccessTokenPayload => {
  const decoded = jwt.verify(token, getJwtSecret()) as AccessTokenPayload;
  if (decoded.type !== 'access' || !decoded.sub || !decoded.role) {
    throw new Error('Invalid access token payload.');
  }
  return decoded;
};

export const getRefreshTokenExpiryDate = (): Date => {
  const days = Number(process.env.JWT_REFRESH_EXPIRES_DAYS) || 30;
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};
