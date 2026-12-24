import { Router } from 'express';
import {
  changePassword,
  forgotPassword,
  getMe,
  login,
  logout,
  logoutAll,
  refresh,
  resetPassword,
} from '../controllers/auth.controller';
import { authenticateUser, verifyActiveAccount } from '../middlewares/auth.middleware';
import { authRateLimiter } from '../middlewares/rateLimiter';
import { validateRequest } from '../middlewares/validateRequest';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  logoutSchema,
  refreshSchema,
  resetPasswordSchema,
} from '../validators/auth.validators';

const router = Router();

router.post('/login', authRateLimiter, validateRequest(loginSchema), login);
router.post('/refresh', authRateLimiter, validateRequest(refreshSchema), refresh);
router.post('/logout', validateRequest(logoutSchema), logout);
router.post('/forgot-password', authRateLimiter, validateRequest(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', authRateLimiter, validateRequest(resetPasswordSchema), resetPassword);

router.get('/me', authenticateUser, verifyActiveAccount, getMe);
router.post('/logout-all', authenticateUser, verifyActiveAccount, logoutAll);
router.post(
  '/change-password',
  authenticateUser,
  verifyActiveAccount,
  validateRequest(changePasswordSchema),
  changePassword,
);

export default router;
